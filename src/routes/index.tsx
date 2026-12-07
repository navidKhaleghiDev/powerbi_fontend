import { createFileRoute } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { OverviewPage } from '@/features/dashboards/pages/OverviewPage';

export const Route = createFileRoute('/')({
  beforeLoad: requireSession,
  component: OverviewPage,
});
