// Remembers that a code was requested. Opening the Mail app may make iOS reload our page,
// and the person must come back to the code field, not to the start.

const KEY = 'librarie.pending-login';
const VALID_MS = 10 * 60 * 1000;

export interface PendingLogin {
  email: string;
  requestedAt: number;
}

export function savePending(pending: PendingLogin): void {
  localStorage.setItem(KEY, JSON.stringify(pending));
}

/** The pending login, or null when there is none or its code has expired. */
export function loadPending(now = Date.now()): PendingLogin | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as PendingLogin | null;
    return saved && now - saved.requestedAt < VALID_MS ? saved : null;
  } catch {
    return null;
  }
}

export function clearPending(): void {
  localStorage.removeItem(KEY);
}
