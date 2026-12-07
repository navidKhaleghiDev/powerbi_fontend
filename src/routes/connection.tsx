import { createFileRoute } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { DataFlowPage } from '@/features/data-flows/pages/DataFlowPage';

export const Route = createFileRoute('/connection')({
  beforeLoad: requireSession,
  component: DataFlowPage,
});
