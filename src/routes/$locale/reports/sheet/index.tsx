import { createFileRoute } from '@tanstack/react-router';

import { ChartsPage } from '@/features/charts/pages/ChartsPage';

export const Route = createFileRoute('/$locale/reports/sheet/')({
  component: ChartsPage,
});
