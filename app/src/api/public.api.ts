// Catalog for church members: no login, read only.
import type { PublicCatalog } from '@librarie/shared';
import { request } from './http';

export const fetchPublicCatalog = () =>
  request<PublicCatalog>('GET', '/public/catalog', undefined, { timeoutMs: 30000 });
