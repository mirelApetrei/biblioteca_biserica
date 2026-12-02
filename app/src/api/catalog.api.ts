// Catalog snapshot endpoint.
import type { CatalogResponse } from '@librarie/shared';
import { request } from './http';

/** Fetches the snapshot, or `notModified` when `version` is already current. */
export function fetchCatalog(version?: string): Promise<CatalogResponse> {
  const query = version ? `?v=${encodeURIComponent(version)}` : '';
  return request<CatalogResponse>('GET', `/catalog${query}`, undefined, { timeoutMs: 30000 });
}
