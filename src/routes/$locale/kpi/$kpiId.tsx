import { createFileRoute, notFound } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/kpi/$kpiId')({
  beforeLoad: ({ params }) => {
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.kpiId)) throw notFound();
  },
  component: function SemanticModelDetail() {
    const { kpiId } = Route.useParams();
    return <div>kpiId: {kpiId}</div>;
  },
});
