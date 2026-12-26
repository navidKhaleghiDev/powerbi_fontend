import { createFileRoute } from '@tanstack/react-router';

import { ConnectionDetailsPage } from '@/features/data-flows/pages/ConnectionDetailsPage';

export const Route = createFileRoute('/$locale/cdc-connections/$connectorName/')({
  component: ConnectionDetailsPage,
});
