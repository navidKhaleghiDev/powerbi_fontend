import { createFileRoute } from '@tanstack/react-router';

import { CreateDashboardPage } from '@/features/dashboards/pages/CreateDashboardPage';

export const Route = createFileRoute('/$locale/reports/dashboard/new')({
  component: CreateDashboardPage,
});
