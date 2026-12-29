import { DashboardLibraryItems } from './DashboardLibraryItems';
import { useGetBuilderCatalog } from '../api/dashboard-builder-api';

interface PropsType {
  search: string;
  active: boolean;
}

export function DashboardSheetsTab({ search, active }: PropsType) {
  const query = useGetBuilderCatalog(active);
  return (
    <DashboardLibraryItems
      type="chart"
      search={search}
      items={query.data ?? []}
      pending={query.isPending}
      error={query.error}
      onRetry={() => {
        void query.refetch();
      }}
    />
  );
}
