import { createFileRoute } from '@tanstack/react-router';

import { CreateConsumerPage } from '@/features/data-flows/pages/ConsumerPage';

export const Route = createFileRoute('/$locale/cdc/$connectorName/consumer')({
  component: CreateConsumerPage,
});
