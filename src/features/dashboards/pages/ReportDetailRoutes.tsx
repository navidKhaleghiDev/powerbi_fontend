import { useParams } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const DashboardDetailRoute = () => {
  const { dashboardId } = useParams({ from: '/reports/dashboard/$dashboardId' });
  return <LocalWorkbookPage key={dashboardId} />;
};

export const SheetDetailRoute = () => {
  const { sheetId } = useParams({ from: '/reports/sheet/$sheetId' });
  return <LocalWorkbookPage key={sheetId} />;
};
