// Admin endpoints: Airtable usage gauge, refresh and the sales report.
import type { ReportPeriod, SalesReport, UsageInfo } from '@librarie/shared';
import { request } from './http';

/** Admin only: Airtable calls used this month. */
export function fetchUsage(): Promise<UsageInfo> {
  return request<UsageInfo>('GET', '/usage');
}

/** Admin only: re-reads Airtable into the Worker's snapshot (about 5 calls). */
export function refreshFromAirtable(): Promise<{ version: string; books: number }> {
  return request('POST', '/admin/refresh', undefined, { timeoutMs: 60000 });
}

/** Admin only: the running two-week period so far, or the last complete one. */
export function fetchReport(period: ReportPeriod): Promise<SalesReport> {
  return request('GET', `/admin/report?period=${period}`, undefined, { timeoutMs: 30000 });
}

/** Admin only: emails that report to the admin. */
export function sendReport(period: ReportPeriod): Promise<{ ok: true }> {
  return request('POST', '/admin/report/send', { period }, { timeoutMs: 60000 });
}
