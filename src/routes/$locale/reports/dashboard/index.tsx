import { createFileRoute } from '@tanstack/react-router';

import { DashboardsPage } from '@/features/dashboards/pages/DashboardsPage';

export const Route = createFileRoute('/$locale/reports/dashboard/')({
  component: DashboardsPage,
});
