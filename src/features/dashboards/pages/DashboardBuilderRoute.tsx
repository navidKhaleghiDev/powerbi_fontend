import { useSearch } from '@tanstack/react-router';

import { CreateDashboardPage } from './CreateDashboardPage';

export function DashboardBuilderRoute() {
  const { dashboardId } = useSearch({ from: '/$locale/reports/dashboard/new' });
  return <CreateDashboardPage key={dashboardId ?? 'new'} dashboardId={dashboardId} />;
}
