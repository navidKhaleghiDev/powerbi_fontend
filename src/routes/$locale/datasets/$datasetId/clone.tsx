import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/datasets/$datasetId/clone')({
  beforeLoad: ({ params }) =>
    redirect({ to: '/$locale/dashboard', params: { locale: params.locale }, replace: true }),
});
