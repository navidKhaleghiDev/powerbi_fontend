import { useSearch } from '@tanstack/react-router';

import { CreateDashboardPage } from './CreateDashboardPage';

// TODO :  put this logic inside of the te createDashboardPage for me do not make another page based on this for me
// If posible handle this in the tanstck routs folder itself this kind of logic i mean in here
export function DashboardBuilderRoute() {
  const { dashboardId } = useSearch({ from: '/$locale/reports/dashboard/new' });
  return <CreateDashboardPage key={dashboardId ?? 'new'} dashboardId={dashboardId} />;
}
