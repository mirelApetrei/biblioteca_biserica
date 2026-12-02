// Random ids for idempotency keys (crypto.randomUUID needs a secure context, which a PWA is).

/** Returns a new random UUID v4. */
export function newId(): string {
  return crypto.randomUUID();
}
