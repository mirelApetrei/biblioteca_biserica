// Durable Object, one per email: holds the current login code and counts attempts.
// It is strongly consistent (unlike KV), so parallel guesses cannot dodge the limits.

export const CODE_TTL_MS = 10 * 60 * 1000;
export const RESEND_WAIT_MS = 60 * 1000;
export const MAX_ATTEMPTS = 5;
export const MAX_CODES_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

interface State {
  code: string | null;
  expiresAt: number;
  attemptsLeft: number;
  /** When recent codes were issued (last hour). */
  issued: number[];
}

export type IssueResult = { status: 'issued'; code: string } | { status: 'wait' | 'too_many' };
export type VerifyResult = { status: 'ok' | 'wrong' | 'expired' };
type Command =
  | { action: 'issue'; now: number }
  | { action: 'cancel' }
  | { action: 'verify'; code: string; now: number };

/** A uniformly random 6-digit code. */
export function randomCode(): string {
  const limit = Math.floor(2 ** 32 / 1_000_000) * 1_000_000;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while ((buffer[0] as number) >= limit);
  return String((buffer[0] as number) % 1_000_000).padStart(6, '0');
}

export class LoginGate {
  private readonly storage: Pick<DurableObjectStorage, 'get' | 'put'>;

  constructor(state: { storage: Pick<DurableObjectStorage, 'get' | 'put'> }) {
    this.storage = state.storage;
  }

  async fetch(request: Request): Promise<Response> {
    const command = (await request.json()) as Command;
    if (command.action === 'issue') return Response.json(await this.issue(command.now));
    if (command.action === 'verify') {
      return Response.json(await this.verify(command.code, command.now));
    }
    await this.cancel();
    return Response.json({ status: 'ok' });
  }

  private async load(): Promise<State> {
    const saved = await this.storage.get<State>('state');
    return saved ?? { code: null, expiresAt: 0, attemptsLeft: 0, issued: [] };
  }

  private async issue(now: number): Promise<IssueResult> {
    const state = await this.load();
    const issued = state.issued.filter((t) => t > now - HOUR_MS);
    const last = issued.at(-1);
    if (last !== undefined && now - last < RESEND_WAIT_MS) return { status: 'wait' };
    if (issued.length >= MAX_CODES_PER_HOUR) return { status: 'too_many' };
    const code = randomCode();
    await this.storage.put<State>('state', {
      code,
      expiresAt: now + CODE_TTL_MS,
      attemptsLeft: MAX_ATTEMPTS,
      issued: [...issued, now],
    });
    return { status: 'issued', code };
  }

  /** The email could not be sent: forget the code so the person can retry at once. */
  private async cancel(): Promise<void> {
    const state = await this.load();
    await this.storage.put<State>('state', {
      ...state,
      code: null,
      issued: state.issued.slice(0, -1),
    });
  }

  private async verify(code: string, now: number): Promise<VerifyResult> {
    const state = await this.load();
    if (!state.code || state.expiresAt <= now) return { status: 'expired' };
    if (state.code === code) {
      await this.storage.put<State>('state', { ...state, code: null });
      return { status: 'ok' };
    }
    const attemptsLeft = state.attemptsLeft - 1;
    const next = attemptsLeft > 0 ? state.code : null;
    await this.storage.put<State>('state', { ...state, code: next, attemptsLeft });
    return { status: 'wrong' };
  }
}

/** Typed calls to the gate that belongs to `email`. */
export function loginGate(namespace: DurableObjectNamespace, email: string) {
  const send = async <T>(command: Command): Promise<T> => {
    const stub = namespace.get(namespace.idFromName(email));
    const res = await stub.fetch('https://gate/', {
      method: 'POST',
      body: JSON.stringify(command),
    });
    return (await res.json()) as T;
  };
  return {
    issue: (now = Date.now()) => send<IssueResult>({ action: 'issue', now }),
    cancel: () => send<{ status: 'ok' }>({ action: 'cancel' }),
    verify: (code: string, now = Date.now()) => send<VerifyResult>({ action: 'verify', code, now }),
  };
}
