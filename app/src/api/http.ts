// The only place that calls fetch(): adds the token, a timeout and typed errors.
import { API_BASE } from '../config';

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: unknown;
  constructor(status: number, code: string, details?: unknown) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** Thrown when the server could not be reached (offline, timeout, DNS ...). */
export class NetworkError extends Error {}

interface Hooks {
  getToken: () => string | null;
  onUnauthorized: () => void;
}
let hooks: Hooks = { getToken: () => null, onUnauthorized: () => {} };

/** Connects the HTTP layer to the auth store without importing it (keeps layers clean). */
export function configureHttp(next: Hooks): void {
  hooks = next;
}

/** Sends a request and returns the parsed JSON body. */
export async function request<T>(
  method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
  init: { timeoutMs?: number; raw?: Blob } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = hooks.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.raw) headers['Content-Type'] = 'image/jpeg';
  else if (body !== undefined) headers['Content-Type'] = 'application/json';

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: init.raw ?? (body === undefined ? undefined : JSON.stringify(body)),
      signal: AbortSignal.timeout(init.timeoutMs ?? 15000),
    });
  } catch {
    throw new NetworkError('network');
  }
  const data = (await response.json().catch(() => ({}))) as { error?: string; details?: unknown };
  if (!response.ok) {
    if (response.status === 401 && token) hooks.onUnauthorized();
    throw new ApiError(response.status, data.error ?? 'error', data.details);
  }
  return data as T;
}
