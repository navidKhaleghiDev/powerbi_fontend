import { useQuery } from '@tanstack/react-query';

import {
  getSemanticModelTables,
  semanticCatalogTable,
} from '@/features/dashboards/api/saved-semantic-models';
import { getMartColumns } from '@/features/kpis/api/kpi-api';

const KEY_SHEET_COLUMNS = ['arithmetic-fields'] as const;

export function useGetSheetColumns(table: string) {
  const semanticId = table.startsWith('semantic:') ? Number(table.slice(9)) : null;
  return useQuery({
    queryKey: [...KEY_SHEET_COLUMNS, table],
    queryFn: async ({ signal }) =>
      semanticId
        ? semanticCatalogTable(semanticId, await getSemanticModelTables(semanticId, signal)).columns
        : (await getMartColumns(table, signal)).columns,
    enabled: Boolean(table),
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
}
