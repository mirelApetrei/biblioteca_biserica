// PIN hashing with WebCrypto PBKDF2-SHA256. No imports, so scripts can reuse it.

/**
 * Iterations for new hashes. Workers allow at most 100,000, but 100,000 takes about 11 ms
 * of CPU, over the 10 ms free-plan budget. 50,000 keeps login safely inside it; the
 * login lockout is the main defence against guessing. Each STAFF entry stores its own count.
 */
export const PBKDF2_ITERATIONS = 50_000;

function toBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

/** Generates a random 16-byte salt, base64 encoded. */
export function randomSalt(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)));
}

/** Derives a base64 PBKDF2 hash of `pin` with the given base64 salt. */
export async function hashPin(
  pin: string,
  saltB64: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(saltB64), iterations },
    key,
    256,
  );
  return toBase64(new Uint8Array(bits));
}

/** Compares two strings without leaking where they differ. */
export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** True when `pin` hashes to `expectedHash` with the given salt. */
export async function verifyPin(
  pin: string,
  saltB64: string,
  expectedHash: string,
  iterations = PBKDF2_ITERATIONS,
): Promise<boolean> {
  return safeEqual(await hashPin(pin, saltB64, iterations), expectedHash);
}
