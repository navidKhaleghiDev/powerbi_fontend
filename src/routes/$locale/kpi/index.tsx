import { createFileRoute } from '@tanstack/react-router';

import { KpiListPage } from '@/features/kpis/pages/KpiListPage';

export const Route = createFileRoute('/$locale/kpi/')({
  component: KpiListPage,
});
