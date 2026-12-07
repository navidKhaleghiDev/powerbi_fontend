import { createRootRoute, Outlet } from '@tanstack/react-router';

import { NotFound, Workspace } from '@/app/App';

export const Route = createRootRoute({
  component: () => (
    <Workspace>
      <Outlet />
    </Workspace>
  ),
  notFoundComponent: NotFound,
});
