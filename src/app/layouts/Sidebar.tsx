import { Link, useParams } from '@tanstack/react-router';
import {
  BarChart3,
  ChevronDown,
  Database,
  FlaskConical,
  House,
  LayoutGrid,
  Users,
  Workflow,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslations } from 'use-intl';

const focusClassName =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#335dc9]';

const linkClassName = `
  relative flex min-h-10 items-center gap-2 rounded-sm px-3
  whitespace-nowrap text-[#374151] no-underline
  hover:bg-[#f3f7fb]
  transition-[gap,padding-inline] duration-260 ease-[ease]
  group-data-[collapsed=true]/sidebar:justify-center
  group-data-[collapsed=true]/sidebar:gap-0
  group-data-[collapsed=true]/sidebar:px-0
  [@media(max-width:760px)]:justify-center
  [@media(max-width:760px)]:px-0
  ${focusClassName}
`;

const activeLinkClassName = `
  aria-[current=page]:bg-[#edf8fe]
  aria-[current=page]:font-medium
  aria-[current=page]:text-[#1f2937]
  aria-[current=page]:before:absolute
  aria-[current=page]:before:inset-y-2.5
  aria-[current=page]:before:start-0
  aria-[current=page]:before:w-0.5
  aria-[current=page]:before:rounded-xs
  aria-[current=page]:before:bg-[#335dc9]
  aria-[current=page]:before:content-['']
`;

const labelClassName = `
  block max-w-45 overflow-hidden opacity-100
  transition-[max-width,opacity]
  [transition-duration:260ms,160ms]
  ease-[ease]
  group-data-[collapsed=true]/sidebar:max-w-0
  group-data-[collapsed=true]/sidebar:opacity-0
`;

const groupRowClassName = `
  ${linkClassName}
  group/section w-full min-w-0 cursor-pointer
  rounded-[7px] border-0 bg-transparent text-start
`;

const chevronClassName = `
  flex-none transition-transform duration-220 ease-[ease]
  group-aria-[expanded=false]/section:rotate-90
`;

const subnavPanelClassName = `
  grid grid-rows-[0fr] opacity-0
  transition-[grid-template-rows,opacity]
  duration-220 ease-[ease]
  data-[expanded=true]:grid-rows-[1fr]
  data-[expanded=true]:opacity-100
`;

const subnavClassName = `
  grid min-h-0 gap-1 overflow-hidden
  ms-5 border-s border-[#e6eaf0] ps-2
  [@media(max-width:760px)]:hidden
`;

const sublinkClassName = `
  flex min-h-10 items-center rounded-md
  px-2.25 py-0.75
  text-sm leading-[1.4] font-medium
  whitespace-normal text-[#374151] no-underline
  hover:bg-[#f3f7fb] hover:text-[#244cb0]
  aria-[current=page]:bg-[#edf8fe]
  aria-[current=page]:text-[#1f2937]
  aria-[current=page]:hover:text-[#1f2937]
  ${focusClassName}
`;

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);

  const [expandedSections, setExpandedSections] = useState({
    reports: true,
    datasets: true,
  });

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(collapsed);

    return () => {
      delete document.documentElement.dataset.sidebarCollapsed;
    };
  }, [collapsed]);

  const studio = useTranslations('studio');
  const nav = useTranslations('sidebar');
  const financial = useTranslations('financialDashboards');

  const { locale } = useParams({
    from: '/$locale',
  });

  const toggleSection = (section: 'reports' | 'datasets') => {
    setExpandedSections((sections) => ({
      ...sections,
      [section]: !sections[section],
    }));
  };

  return (
    <aside
      data-collapsed={collapsed}
      className="group/sidebar relative z-85 flex h-full w-64 min-w-0 shrink-0 flex-col overflow-hidden border-e border-[#e6eaf0] bg-[#fcfdfe] px-3 py-6 text-sm leading-[1.4] font-medium shadow-none transition-[width] duration-300 ease-in-out data-[collapsed=true]:w-16"
    >
      <div className="flex min-h-12 flex-none items-center justify-between border-b border-[#edf0f4] group-data-[collapsed=true]/sidebar:justify-center">
        <div className="flex min-h-0 items-center justify-start gap-2 px-1 group-data-[collapsed=true]/sidebar:hidden [@media(max-width:760px)]:hidden">
          <img
            src="/brand/netbi-sidebar.svg"
            alt="NETBI"
            width="100"
            height="29"
            className="block h-7.25 w-25 flex-none"
          />
        </div>

        <button
          type="button"
          className={`grid size-7.5 flex-none place-items-center self-center rounded-[7px] border-0 bg-transparent text-[#657187] hover:bg-[#edf4fa] focus-visible:bg-[#edf4fa] ${focusClassName} `}
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? nav('expand') : nav('collapse')}
          aria-expanded={!collapsed}
          title={collapsed ? nav('expand') : nav('collapse')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M14 3v18M6.5 3h11A3.5 3.5 0 0 1 21 6.5v11a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 17.5v-11A3.5 3.5 0 0 1 6.5 3Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              d="m9 10-2 2 2 2"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:#cbd6e5_transparent] overflow-x-hidden overflow-y-auto pt-4">
        <nav className="grid content-start gap-2" aria-label={studio('workspaceNavigation')}>
          <Link
            to="/$locale"
            params={{ locale }}
            activeOptions={{ exact: true }}
            className={`${linkClassName} ${activeLinkClassName}`}
            activeProps={{ 'aria-current': 'page' }}
            title={collapsed ? nav('home') : undefined}
            aria-label={nav('home')}
          >
            <House size={16} strokeWidth={1.7} aria-hidden="true" />

            <span className={labelClassName}>{nav('home')}</span>
          </Link>

          <section className="grid min-w-0 gap-1" aria-label={nav('dashboards')}>
            <button
              type="button"
              className={groupRowClassName}
              aria-label={nav('dashboards')}
              aria-expanded={!collapsed && expandedSections.reports}
              aria-controls={collapsed ? undefined : 'workspace-sidebar-reports-menu'}
              title={collapsed ? nav('dashboards') : undefined}
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false);

                  setExpandedSections((sections) => ({
                    ...sections,
                    reports: true,
                  }));
                } else {
                  toggleSection('reports');
                }
              }}
            >
              <LayoutGrid size={16} strokeWidth={1.7} aria-hidden="true" />

              <span className={`${labelClassName} flex-1`}>{nav('dashboards')}</span>

              {!collapsed && (
                <ChevronDown className={chevronClassName} size={14} aria-hidden="true" />
              )}
            </button>

            {!collapsed && (
              <div
                id="workspace-sidebar-reports-menu"
                className={subnavPanelClassName}
                data-expanded={expandedSections.reports}
                inert={!expandedSections.reports}
              >
                <div className={subnavClassName}>
                  <Link
                    to="/$locale/reports/sheet"
                    params={{ locale }}
                    className={sublinkClassName}
                    activeOptions={{ exact: true }}
                    activeProps={{ 'aria-current': 'page' }}
                  >
                    {nav('sheets')}
                  </Link>

                  <Link
                    to="/$locale/reports/dashboard"
                    params={{ locale }}
                    className={sublinkClassName}
                    activeOptions={{ exact: true }}
                    activeProps={{ 'aria-current': 'page' }}
                  >
                    {nav('dashboardPages')}
                  </Link>
                  <Link
                    to="/$locale/reports/financial"
                    params={{ locale }}
                    search={{}}
                    className={`${sublinkClassName} gap-2`}
                    title={financial('experimental')}
                    aria-label={`${financial('title')} (${financial('experimental')})`}
                    activeOptions={{ exact: false, includeSearch: false }}
                    activeProps={{ 'aria-current': 'page' }}
                  >
                    {financial('title')}
                    <FlaskConical
                      className="ms-auto size-3.5 shrink-0 text-text-warning"
                      strokeWidth={1.7}
                      aria-hidden
                    />
                  </Link>
                </div>
              </div>
            )}
          </section>

          <section className="grid min-w-0 gap-1" aria-label={nav('datasets')}>
            <button
              type="button"
              className={groupRowClassName}
              aria-label={nav('datasets')}
              aria-expanded={!collapsed && expandedSections.datasets}
              aria-controls={collapsed ? undefined : 'workspace-sidebar-datasets-menu'}
              title={collapsed ? nav('datasets') : undefined}
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false);

                  setExpandedSections((sections) => ({
                    ...sections,
                    datasets: true,
                  }));
                } else {
                  toggleSection('datasets');
                }
              }}
            >
              <Database size={16} strokeWidth={1.7} aria-hidden="true" />

              <span className={`${labelClassName} flex-1`}>{nav('datasets')}</span>

              {!collapsed && (
                <ChevronDown className={chevronClassName} size={14} aria-hidden="true" />
              )}
            </button>

            {!collapsed && (
              <div
                id="workspace-sidebar-datasets-menu"
                className={subnavPanelClassName}
                data-expanded={expandedSections.datasets}
                inert={!expandedSections.datasets}
              >
                <div className={subnavClassName}>
                  {/* Marts navigation is temporarily hidden.
                  <Link
                    to="/$locale/datasource/mart"
                    params={{ locale }}
                    className={sublinkClassName}
                    activeOptions={{
                      exact: false,
                      includeSearch: false,
                    }}
                    activeProps={{ 'aria-current': 'page' }}
                  >
                    {nav('marts')}
                  </Link>
                  */}

                  <Link
                    to="/$locale/datasource/semantic-layer"
                    params={{ locale }}
                    className={sublinkClassName}
                    activeOptions={{
                      exact: false,
                      includeSearch: false,
                    }}
                    activeProps={{ 'aria-current': 'page' }}
                  >
                    {nav('semanticLayer')}
                  </Link>
                </div>
              </div>
            )}
          </section>

          <Link
            to="/$locale/kpi"
            params={{ locale }}
            activeOptions={{ exact: false }}
            className={`${linkClassName} ${activeLinkClassName}`}
            activeProps={{ 'aria-current': 'page' }}
            title={collapsed ? nav('indicators') : undefined}
            aria-label={nav('indicators')}
          >
            <BarChart3 size={16} strokeWidth={1.7} aria-hidden="true" />

            <span className={labelClassName}>{nav('indicators')}</span>
          </Link>

          <Link
            to="/$locale/users"
            params={{ locale }}
            activeOptions={{ exact: false }}
            className={`${linkClassName} ${activeLinkClassName}`}
            activeProps={{ 'aria-current': 'page' }}
            title={collapsed ? nav('users') : undefined}
            aria-label={nav('users')}
          >
            <Users size={16} strokeWidth={1.7} aria-hidden="true" />

            <span className={labelClassName}>{nav('users')}</span>
          </Link>

          <Link
            to="/$locale/cdc-connections"
            params={{ locale }}
            activeOptions={{
              exact: false,
              includeSearch: false,
            }}
            className={`${linkClassName} ${activeLinkClassName}`}
            activeProps={{ 'aria-current': 'page' }}
            title={collapsed ? studio('cdcConnections') : undefined}
            aria-label={studio('cdcConnections')}
          >
            <Workflow size={16} strokeWidth={1.7} aria-hidden="true" />

            <span className={labelClassName}>{studio('cdcConnections')}</span>
          </Link>
        </nav>
      </div>
    </aside>
  );
}
