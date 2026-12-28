import { createFileRoute, notFound } from '@tanstack/react-router';

import { DashboardViewPage } from '@/features/dashboards/pages/DashboardViewPage';

export const Route = createFileRoute('/$locale/datasource/semantic-layer/$semanticModelId')({
  beforeLoad: ({ params }) => {
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.semanticModelId)) throw notFound();
  },
  component: function SemanticModelDetail() {
    const { semanticModelId } = Route.useParams();
    return (
      <DashboardViewPage
        key={semanticModelId}
        initialView="semantic"
        semanticModelId={Number(semanticModelId)}
      />
    );
  },
});
