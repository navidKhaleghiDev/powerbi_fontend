import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/datasets')({
  beforeLoad: ({ params }) => redirect({ to: '/$locale/dashboard', params, replace: true }),
});
