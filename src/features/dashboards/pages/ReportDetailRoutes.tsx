import { useParams } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const DashboardDetailRoute = () => {
  const { dashboardId } = useParams({ from: '/$locale/reports/dashboard/$dashboardId' });
  return <LocalWorkbookPage key={dashboardId} />;
};

export const SheetDetailRoute = () => {
  const { sheetId } = useParams({ from: '/$locale/reports/sheet/$sheetId' });
  return <LocalWorkbookPage key={sheetId} />;
};
