// Login tokens: HS256 JWTs signed with JWT_SECRET (hono/jwt), valid for 30 days.
import type { SessionUser } from '@librarie/shared';
import { sign, verify } from 'hono/jwt';

export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** Creates a signed token for `user`. `nowSec` is injectable for tests. */
export function signSession(
  user: SessionUser,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<string> {
  const claims = {
    sub: user.name,
    role: user.role,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  return sign(claims, secret, 'HS256');
}

/** Returns the user inside a valid, unexpired token, or null for anything else. */
export async function verifySession(token: string, secret: string): Promise<SessionUser | null> {
  try {
    const claims = await verify(token, secret, 'HS256');
    const { sub, role } = claims;
    if (typeof sub !== 'string' || (role !== 'admin' && role !== 'staff')) return null;
    return { name: sub, role };
  } catch {
    return null;
  }
}
