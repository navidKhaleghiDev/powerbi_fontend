import { createFileRoute, notFound } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';
import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const Route = createFileRoute('/datasource/mart/$martId')({
  beforeLoad: ({ params }) => {
    requireSession();
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!params.martId.trim()) throw notFound();
  },
  component: function MartDetail() {
    const { martId } = Route.useParams();
    return <LocalWorkbookPage key={martId} initialView="source" martId={martId} />;
  },
});
