import { createFileRoute } from '@tanstack/react-router';

import { DataFlowPage } from '@/features/data-flows/pages/DataFlowPage';

export const Route = createFileRoute('/$locale/cdc/connection')({
  component: DataFlowPage,
});
