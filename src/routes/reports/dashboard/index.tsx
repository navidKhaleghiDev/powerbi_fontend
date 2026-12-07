import { createFileRoute } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { CreateDashboardPage } from '@/features/dashboards/pages/CreateDashboardPage';

export const Route = createFileRoute('/reports/dashboard/')({
  beforeLoad: requireSession,
  component: CreateDashboardPage,
});
