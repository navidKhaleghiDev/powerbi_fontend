import { createFileRoute } from '@tanstack/react-router';

import { ReportsPage } from '@/features/dashboards/pages/ReportsPage';

export const Route = createFileRoute('/$locale/reports/')({
  validateSearch: (search): { tab?: 'sheets' } => ({
    tab: search.tab === 'sheets' ? 'sheets' : undefined,
  }),
  component: ReportsPage,
});
