// Librarians' sales waiting for the admin, the admin's decision, and per-user messages.
import type { Movement, Notice } from '@librarie/shared';
import { request } from './http';

export async function fetchPendingSales(): Promise<Movement[]> {
  return (await request<{ sales: Movement[] }>('GET', '/sales/pending')).sales;
}

export async function confirmSales(ids: string[]): Promise<number> {
  return (await request<{ changed: number }>('POST', '/sales/confirm', { ids })).changed;
}

export async function cancelSales(ids: string[]): Promise<number> {
  return (await request<{ changed: number }>('POST', '/sales/cancel', { ids })).changed;
}

/** Messages for the signed-in user; the server forgets them once read. */
export async function takeNotices(): Promise<Notice[]> {
  return (await request<{ notices: Notice[] }>('POST', '/sales/notices')).notices;
}
