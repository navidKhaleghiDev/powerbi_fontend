import { useParams, useSearch } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export function DashboardDetailRoute() {
  const { dashboardId } = useParams({ from: '/$locale/reports/dashboard/$dashboardId' });
  const { edit } = useSearch({ from: '/$locale/reports/dashboard/$dashboardId' });
  return <LocalWorkbookPage key={`${dashboardId}-${edit}`} initialDashboardEditing={edit} />;
}

export function SheetDetailRoute() {
  const { sheetId } = useParams({ from: '/$locale/reports/sheet/$sheetId' });
  return <LocalWorkbookPage key={sheetId} />;
}
