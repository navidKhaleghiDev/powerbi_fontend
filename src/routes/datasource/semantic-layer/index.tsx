import { createFileRoute } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const Route = createFileRoute('/datasource/semantic-layer/')({
  component: () => <LocalWorkbookPage initialView="semantic" />,
});
