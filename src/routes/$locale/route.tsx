import { createFileRoute, notFound, redirect } from '@tanstack/react-router';

import { LocaleWorkspace, NotFound } from '@/app/App';
import { hasAccessToken } from '@/features/auth/api/auth-api';

export const Route = createFileRoute('/$locale')({
  beforeLoad: ({ location, params }) => {
    // TanStack Router uses this thrown value to render the route's 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (params.locale !== 'en' && params.locale !== 'fa') throw notFound();
    const pathname = location.pathname.replace(/\/$/, '');
    const isPublicRoute = pathname === `/${params.locale}/login`;
    if (!isPublicRoute && !hasAccessToken()) {
      // TanStack Router uses thrown redirects to stop loading private child routes.
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({ to: '/$locale/login', params, replace: true });
    }
  },
  component: LocaleWorkspace,
  notFoundComponent: NotFound,
});
