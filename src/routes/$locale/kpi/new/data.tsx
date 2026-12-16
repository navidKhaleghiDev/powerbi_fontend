import { createFileRoute } from '@tanstack/react-router';

import { KpiDataTargetPage } from '@/features/kpis/pages/KpiDataTargetPage';

export const Route = createFileRoute('/$locale/kpi/new/data')({
  component: KpiDataTargetPage,
});
