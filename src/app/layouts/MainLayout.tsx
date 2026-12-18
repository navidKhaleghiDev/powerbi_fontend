import { Sidebar } from 'lucide-react';

import { Navbar } from './Navbar';

import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  editor?: boolean;
  create?: boolean;
}

const shellClassName = `
  grid
  [--app-sidebar-width:224px]
  grid-cols-[var(--app-sidebar-width)_minmax(0,1fr)]
  grid-rows-[64px_minmax(0,1fr)]
  gap-0
  transition-[grid-template-columns]
  duration-260
  ease-[ease]
  [html[data-sidebar-collapsed=true]_&]:[--app-sidebar-width:68px]
  [@media(max-width:760px)]:[--app-sidebar-width:58px]
  [&>aside]:col-start-1
  [&>aside]:row-span-full
  print:block
`;

const pageClassName = `
  min-h-0 min-w-0 overflow-visible
  rounded-(--workspace-radius-shell)
  border-0 bg-[#e6e6e65c]
  p-6 text-sm leading-normal outline-none
  shadow-[inset_0_1px_0_#ffffff80,0_12px_32px_#3f3f4610]

  [&_section>h2]:tracking-[-0.25px]
  [&_section>div>h2]:tracking-[-0.25px]

  [&_:is(input:not([type=checkbox]):not([type=radio]),[data-slot=select-trigger],textarea)]:border-[#7082a052]
  [&_:is(input:not([type=checkbox]):not([type=radio]),[data-slot=select-trigger],textarea)]:bg-white/50
  [&_:is(input:not([type=checkbox]):not([type=radio]),[data-slot=select-trigger],textarea)]:rounded-(--workspace-radius-control)
  [&_:is(input:not([type=checkbox]):not([type=radio]),[data-slot=select-trigger],textarea)]:shadow-[inset_0_1px_2px_#48608504]

  [&_:is(input,[data-slot=select-trigger],textarea):focus-visible]:border-[#64748b]
  [&_:is(input,[data-slot=select-trigger],textarea):focus-visible]:outline-none
  [&_:is(input,[data-slot=select-trigger],textarea):focus-visible]:shadow-none

  [&_[data-slot=button]]:rounded-(--workspace-radius-control)

  [&_[data-slot=button][data-variant=default]]:bg-[#4b5563]
  [&_[data-slot=button][data-variant=default]]:shadow-[inset_0_1px_0_#ffffff80,0_4px_12px_rgb(75_85_99/9%)]
  [&_[data-slot=button][data-variant=default]:hover]:bg-[#374151]

  [&_[data-slot=button][data-variant=outline]]:border-[#7082a047]
  [&_[data-slot=button][data-variant=outline]]:bg-white/50
  [&_[data-slot=button][data-variant=outline]]:shadow-none
`;

export function MainLayout({ children, editor = false, create = false }: Props) {
  return (
    <div dir={!editor && create ? 'ltr' : undefined} className={shellClassName}>
      <Navbar />

      {editor ? (
        <main
          id="workspace-content"
          tabIndex={-1}
          className="col-start-2 row-start-2 min-h-[calc(100dvh-64px)] min-w-0 overflow-auto bg-[#f5f8fc] has-[.nb-dashboard-builder-page]:col-start-1 has-[.nb-dashboard-builder-page]:row-start-1 has-[.nb-dashboard-builder-page]:h-dvh has-[.nb-dashboard-builder-page]:min-h-dvh"
        >
          {children}
        </main>
      ) : (
        <div className="isolate col-start-2 row-start-2 grid min-h-[calc(100dvh-64px)] min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-4.5">
          <main tabIndex={-1} className={pageClassName}>
            {children}
          </main>
        </div>
      )}

      <Sidebar />
    </div>
  );
}
