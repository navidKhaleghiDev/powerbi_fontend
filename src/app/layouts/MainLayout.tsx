import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  editor?: boolean;
  create?: boolean;
}

export function MainLayout({ children }: Props) {
  return (
    <div dir="rtl" className="flex h-dvh w-full overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar />
        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-h-[calc(100dvh-64px)] min-w-0 flex-1 overflow-auto bg-[#f5f8fc] has-[.nb-dashboard-builder-page]:col-start-1 has-[.nb-dashboard-builder-page]:row-start-1 has-[.nb-dashboard-builder-page]:h-dvh has-[.nb-dashboard-builder-page]:min-h-dvh"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
