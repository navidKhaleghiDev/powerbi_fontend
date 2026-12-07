import { createFileRoute, notFound } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const Route = createFileRoute('/datasource/semantic-layer/$semanticModelId')({
  beforeLoad: ({ params }) => {
    requireSession();
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.semanticModelId)) throw notFound();
  },
  component: function SemanticModelDetail() {
    const { semanticModelId } = Route.useParams();
    return (
      <LocalWorkbookPage
        key={semanticModelId}
        initialView="semantic"
        semanticModelId={Number(semanticModelId)}
      />
    );
  },
});
