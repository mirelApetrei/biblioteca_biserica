// Login endpoints.
import type { LoginResponse } from '@librarie/shared';
import { request } from './http';

/** Names shown in the login picker. */
export async function fetchStaffNames(): Promise<string[]> {
  return (await request<{ names: string[] }>('GET', '/auth/staff')).names;
}

/** Exchanges name + PIN for a session token. */
export function login(name: string, pin: string): Promise<LoginResponse> {
  return request<LoginResponse>('POST', '/auth/login', { name, pin });
}
