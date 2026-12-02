// Stock movement endpoints.
import type { Movement, MovementInput, MovementResult } from '@librarie/shared';
import { request } from './http';

/** Sends up to 10 movements; the server applies each one at most once. */
export async function postMovements(movements: MovementInput[]): Promise<MovementResult[]> {
  return (await request<{ results: MovementResult[] }>('POST', '/movements', { movements }))
    .results;
}

/** Recent movements, optionally for a single book. */
export async function fetchMovements(bookId?: string): Promise<Movement[]> {
  const query = bookId ? `?bookId=${encodeURIComponent(bookId)}` : '';
  return (await request<{ movements: Movement[] }>('GET', `/movements${query}`)).movements;
}
