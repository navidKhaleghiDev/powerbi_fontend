import { DashboardLibraryItems } from './DashboardLibraryItems';
import { useGetBuilderIndicatorCatalog } from '../api/dashboard-builder-api';

interface PropsType {
  search: string;
  active: boolean;
}

export function DashboardKpisTab({ search, active }: PropsType) {
  const query = useGetBuilderIndicatorCatalog(active);
  return (
    <DashboardLibraryItems
      type="indicator"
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
