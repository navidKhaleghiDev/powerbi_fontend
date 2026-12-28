import { createFileRoute, notFound } from '@tanstack/react-router';

import { KpiIndicatorDetails } from '@/features/kpis/components/KpiIndicatorDetails';

export const Route = createFileRoute('/$locale/kpi/$kpiId')({
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.kpiId)) throw notFound();
  },
  component: IndicatorDetailRoute,
});

// The route exports its configuration alongside this wrapper.
// eslint-disable-next-line react-refresh/only-export-components
function IndicatorDetailRoute() {
  const { kpiId } = Route.useParams();
  return <KpiIndicatorDetails indicatorId={Number(kpiId)} />;
}
