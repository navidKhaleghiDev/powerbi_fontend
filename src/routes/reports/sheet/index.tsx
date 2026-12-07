import { createFileRoute } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const Route = createFileRoute('/reports/sheet/')({
  beforeLoad: requireSession,
  component: () => <LocalWorkbookPage initialView="new-sheet" />,
});
