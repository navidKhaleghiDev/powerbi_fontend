import { createFileRoute } from '@tanstack/react-router';

import { KpiReviewPage } from '@/features/kpis/pages/KpiReviewPage';

export const Route = createFileRoute('/$locale/kpi/new/review')({
  component: KpiReviewPage,
});
