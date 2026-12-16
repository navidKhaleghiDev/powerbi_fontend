import { createFileRoute } from '@tanstack/react-router';

import { KpiCreateLayout } from '@/features/kpis/components/KpiCreateLayout';

export const Route = createFileRoute('/$locale/kpi/new')({
  component: KpiCreateLayout,
});
