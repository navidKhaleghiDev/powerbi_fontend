import { createFileRoute } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { DataFlowsPage } from '@/features/data-flows/pages/DataFlowsPage';

export const Route = createFileRoute('/cdc')({
  beforeLoad: requireSession,
  component: DataFlowsPage,
});
