// Login tokens: HS256 JWTs signed with JWT_SECRET (hono/jwt), valid for 30 days.
// They only carry the email; the role is looked up on every request, so changes apply at once.
import { sign, verify } from 'hono/jwt';

export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** Creates a signed token for `email`. `nowSec` is injectable for tests. */
export function signSession(
  email: string,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<string> {
  return sign({ sub: email, iat: nowSec, exp: nowSec + SESSION_TTL_SECONDS }, secret, 'HS256');
}

/** Returns the email inside a valid, unexpired token, or null for anything else. */
export async function verifySession(token: string, secret: string): Promise<string | null> {
  try {
    const { sub } = await verify(token, secret, 'HS256');
    return typeof sub === 'string' ? sub : null;
  } catch {
    return null;
  }
}
