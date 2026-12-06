import { createFileRoute } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const Route = createFileRoute('/$locale/sheets')({
  component: () => <LocalWorkbookPage initialView="sheets-list" />,
});
