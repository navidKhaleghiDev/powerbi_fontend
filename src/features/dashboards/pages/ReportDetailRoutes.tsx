import { useParams, useSearch } from '@tanstack/react-router';

import { DashboardViewPage } from './DashboardViewPage';

export function DashboardDetailRoute() {
  const { dashboardId } = useParams({ from: '/$locale/reports/dashboard/$dashboardId' });
  const { edit } = useSearch({ from: '/$locale/reports/dashboard/$dashboardId' });
  return <DashboardViewPage key={`${dashboardId}-${edit}`} initialDashboardEditing={edit} />;
}

export function SheetDetailRoute() {
  const { sheetId } = useParams({ from: '/$locale/reports/sheet/$sheetId' });
  return <DashboardViewPage key={sheetId} />;
}
