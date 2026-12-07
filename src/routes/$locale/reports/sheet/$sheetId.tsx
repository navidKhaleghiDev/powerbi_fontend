import { createFileRoute, notFound } from '@tanstack/react-router';

import { ChartSheetDetailPage } from '@/features/charts/pages/ChartSheetPage';

export const Route = createFileRoute('/$locale/reports/sheet/$sheetId')({
  beforeLoad: ({ params }) => {
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.sheetId)) throw notFound();
  },
  component: ChartSheetDetailPage,
});
