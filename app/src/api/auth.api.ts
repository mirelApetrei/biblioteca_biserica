// Login endpoints: ask for a code by email, exchange it for a token, re-read who I am.
import type { LoginResponse, SessionUser } from '@librarie/shared';
import { request } from './http';

/** Emails a 6-digit code, if the address is on the list. */
export function requestCode(email: string): Promise<{ ok: true }> {
  return request('POST', '/auth/request-code', { email }, { timeoutMs: 30000 });
}

/** Exchanges email + code for a session token. */
export function verifyCode(email: string, code: string): Promise<LoginResponse> {
  return request<LoginResponse>('POST', '/auth/verify-code', { email, code });
}

/** The current user as the server sees them now (the role may have changed). */
export function fetchMe(): Promise<SessionUser> {
  return request<SessionUser>('GET', '/auth/me');
}
