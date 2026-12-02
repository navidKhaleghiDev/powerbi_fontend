import { API_CONSUMER_RELATION_BETWEEN_TABLES } from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export const discoverTableRelations = (tables: string[]): Promise<unknown> =>
  http.post<unknown>(API_CONSUMER_RELATION_BETWEEN_TABLES, { tables });
