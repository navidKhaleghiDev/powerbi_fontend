import { createFileRoute, Outlet } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';

export const Route = createFileRoute('/datasource/mart')({
  beforeLoad: requireSession,
  component: Outlet,
});
