import { createFileRoute, notFound, redirect } from '@tanstack/react-router';

import { LocaleWorkspace } from '@/app/layouts/LocaleWorkSpace';
import { NotFound } from '@/app/layouts/NotFound';
import { TOKEN_CONFIG } from '@/shared/network/config';

export const Route = createFileRoute('/$locale')({
  beforeLoad: ({ location, params }) => {
    if (params.locale !== 'en' && params.locale !== 'fa') {
      // TanStack Router uses this thrown value to render the route's 404 boundary.
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw notFound();
    }

    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    const isPublicRoute = pathname === `/${params.locale}/login`;
    if (!isPublicRoute && !localStorage.getItem(TOKEN_CONFIG.accessTokenKey)) {
      // TanStack Router uses this thrown value to redirect to the public login route.
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw redirect({
        to: '/$locale/login',
        params: { locale: params.locale },
        replace: true,
      });
    }
  },
  component: LocaleWorkspace,
  notFoundComponent: NotFound,
});
