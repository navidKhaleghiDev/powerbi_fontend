import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/$locale/datasource/')({
  beforeLoad: ({ params }) => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    throw redirect({ to: '/$locale', params: { locale: params.locale } });
  },
});
