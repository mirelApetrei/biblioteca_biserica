// Admin only: which librarians may add books, and until when.
import type { Adder } from '@librarie/shared';
import { request } from './http';

export async function fetchAdders(): Promise<Adder[]> {
  return (await request<{ adders: Adder[] }>('GET', '/adders')).adders;
}

/** `until` is an ISO time, or null to close it now. */
export async function setAdders(emails: string[], until: string | null): Promise<Adder[]> {
  return (await request<{ adders: Adder[] }>('POST', '/adders', { emails, until })).adders;
}
