import { useLocation } from '@tanstack/react-router';

import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

import type { ReactNode } from 'react';

const FULLSCREEN_ROUTES = [
  '/login',
  '/kpi/new',
  '/dashboard/builder',
  '/datasource/semantic-layer',
  '/datasource/mart',
  '/reports/dashboard/new',
  '/reports/sheet/new',
] as const;

function isFullscreenRoute(pathname: string): boolean {
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';

  return FULLSCREEN_ROUTES.some(
    (route) => routePath === route || routePath.startsWith(`${route}/`),
  );
}

interface Props {
  children: ReactNode;
}

export function MainLayout({ children }: Props) {
  const pathname = useLocation({
    select: (location) => location.pathname,
  });

  const fullscreen = isFullscreenRoute(pathname);

  return (
    <div className="flex h-dvh w-full overflow-hidden">
      {!fullscreen && <Sidebar />}
      <div className="flex min-w-0 flex-1 flex-col">
        {!fullscreen && <Navbar />}
        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-auto bg-[#f5f8fc]"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
