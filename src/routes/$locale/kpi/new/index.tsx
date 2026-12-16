import { createFileRoute } from '@tanstack/react-router';

import { KpiDetailsPage } from '@/features/kpis/pages/KpiDetailsPage';

export const Route = createFileRoute('/$locale/kpi/new/')({
  component: KpiDetailsPage,
});
