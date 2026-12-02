// Operations endpoints: Airtable usage gauge and admin refresh.
import type { UsageInfo } from '@librarie/shared';
import { request } from './http';

/** Airtable calls used this month. */
export function fetchUsage(): Promise<UsageInfo> {
  return request<UsageInfo>('GET', '/usage');
}

/** Admin only: re-reads Airtable into the Worker's snapshot (about 5 calls). */
export function refreshFromAirtable(): Promise<{ version: string; books: number }> {
  return request('POST', '/admin/refresh', undefined, { timeoutMs: 60000 });
}
