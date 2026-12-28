import { createFileRoute } from '@tanstack/react-router';

import { KpiCreatePage } from '@/features/kpis/pages/KpiCreatePage';

export const Route = createFileRoute('/$locale/kpi/new/')({
  validateSearch: (search: Record<string, unknown>): { step?: 'settings' } => ({
    step: search.step === 'settings' ? 'settings' : undefined,
  }),
  component: KpiCreatePage,
});
