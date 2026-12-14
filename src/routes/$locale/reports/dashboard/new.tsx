import { createFileRoute } from '@tanstack/react-router';

import { DashboardBuilderRoute } from '@/features/dashboards/pages/DashboardBuilderRoute';

export const Route = createFileRoute('/$locale/reports/dashboard/new')({
  validateSearch: (search: Record<string, unknown>): { dashboardId?: number } => ({
    dashboardId:
      typeof search.dashboardId === 'number' &&
      Number.isInteger(search.dashboardId) &&
      search.dashboardId > 0
        ? search.dashboardId
        : typeof search.dashboardId === 'string' && /^[1-9]\d*$/.test(search.dashboardId)
          ? Number(search.dashboardId)
          : undefined,
  }),
  component: DashboardBuilderRoute,
});
