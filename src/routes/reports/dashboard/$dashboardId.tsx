import { createFileRoute, notFound } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { DashboardDetailRoute } from '@/features/dashboards/pages/ReportDetailRoutes';

export const Route = createFileRoute('/reports/dashboard/$dashboardId')({
  beforeLoad: ({ params }) => {
    requireSession();
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.dashboardId)) throw notFound();
  },
  component: DashboardDetailRoute,
});
