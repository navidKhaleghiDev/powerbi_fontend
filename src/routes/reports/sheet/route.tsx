import { createFileRoute, Outlet } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';

export const Route = createFileRoute('/reports/sheet')({
  beforeLoad: requireSession,
  component: Outlet,
});
