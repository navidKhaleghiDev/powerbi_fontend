import { createRootRoute } from '@tanstack/react-router';

import { NotFound } from '@/app/layouts/NotFound';
import { RootLayout } from '@/app/layouts/RootLayout';

export const Route = createRootRoute({
  component: RootLayout,
  notFoundComponent: NotFound,
});
