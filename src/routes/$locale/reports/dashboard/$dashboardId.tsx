import { createFileRoute, notFound } from '@tanstack/react-router';

import { DashboardDetailRoute } from '@/features/dashboards/pages/ReportDetailRoutes';

export const Route = createFileRoute('/$locale/reports/dashboard/$dashboardId')({
  validateSearch: (search: Record<string, unknown>): { edit?: boolean } => ({
    edit: search.edit === true ? true : undefined,
  }),
  beforeLoad: ({ params }) => {
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.dashboardId)) throw notFound();
  },
  component: DashboardDetailRoute,
});
