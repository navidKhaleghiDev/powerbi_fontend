import { createFileRoute } from '@tanstack/react-router';

import { ChartSheetPage } from '@/features/charts/pages/ChartSheetPage';

export const Route = createFileRoute('/$locale/reports/sheet/new')({
  component: ChartSheetPage,
});
