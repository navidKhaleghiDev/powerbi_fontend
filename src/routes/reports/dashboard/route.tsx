import { createFileRoute, Outlet } from '@tanstack/react-router';

import { requireSession } from '@/app/protected-route';

export const Route = createFileRoute('/reports/dashboard')({
  beforeLoad: requireSession,
  component: Outlet,
});
