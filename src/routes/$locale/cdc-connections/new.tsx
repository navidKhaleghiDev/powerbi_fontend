import { createFileRoute } from '@tanstack/react-router';

import { DataFlowPage } from '@/features/data-flows/pages/DataFlowPage';

export const Route = createFileRoute('/$locale/cdc-connections/new')({
  component: DataFlowPage,
});
