import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/kpi/new/data')({
  beforeLoad: ({ params }) => {
    return redirect({ to: '/$locale/kpi/new', params: { locale: params.locale }, replace: true });
  },
});
