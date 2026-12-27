import { createFileRoute } from '@tanstack/react-router';

import { KpiCreatePage } from '@/features/kpis/pages/KpiCreatePage';

export const Route = createFileRoute('/$locale/kpi/new/data')({
  component: KpiCreatePage,
});
