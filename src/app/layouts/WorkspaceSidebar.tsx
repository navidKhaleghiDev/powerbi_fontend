import { Link, useLocation, useParams } from '@tanstack/react-router';
import { ChevronDown, Database, House, LayoutGrid, Workflow } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslations } from 'use-intl';

export const WorkspaceSidebar = () => {
  const studio = useTranslations('studio');
  const nav = useTranslations('sidebar');
  const { pathname } = useLocation();
  const { locale } = useParams({ from: '/$locale' });
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';
  const [collapsed, setCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState({ reports: true, datasets: true });

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(collapsed);
    return () => {
      delete document.documentElement.dataset.sidebarCollapsed;
    };
  }, [collapsed]);

  const sectionActive = (path: string) => routePath === path || routePath.startsWith(`${path}/`);
  const toggleSection = (section: 'reports' | 'datasets') => {
    setExpandedSections((sections) => ({ ...sections, [section]: !sections[section] }));
  };

  return (
    <aside
      className={collapsed ? 'workspace-sidebar is-collapsed' : 'workspace-sidebar'}
      aria-label={studio('workspaceNavigation')}
    >
      <div className="workspace-sidebar-top">
        <div className="workspace-sidebar-brand">
          <img src="/brand/netbi-sidebar.svg" alt="NETBI" width="100" height="29" />
        </div>
        <button
          type="button"
          className="workspace-sidebar-toggle"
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
      <div className="workspace-sidebar-scroll">
        <nav className="workspace-sidebar-nav" aria-label={studio('workspaceNavigation')}>
          <Link
            to="/$locale"
            params={{ locale }}
            activeOptions={{ exact: true }}
            className="workspace-sidebar-link"
            activeProps={{ className: 'is-active', 'aria-current': 'page' }}
            title={collapsed ? nav('home') : undefined}
            aria-label={nav('home')}
          >
            <House size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{nav('home')}</span>
          </Link>

          <section
            className={`workspace-sidebar-group${sectionActive('/reports') ? 'is-active' : ''}`}
            aria-label={nav('dashboards')}
          >
            <div className="workspace-sidebar-group-row">
              <Link
                to="/$locale/reports"
                params={{ locale }}
                activeOptions={{ exact: false, includeSearch: false }}
                className="workspace-sidebar-link"
                activeProps={{ className: 'is-active', 'aria-current': 'page' }}
                title={collapsed ? nav('dashboards') : undefined}
                aria-label={nav('dashboards')}
              >
                <LayoutGrid size={16} strokeWidth={1.7} aria-hidden="true" />
                <span>{nav('dashboards')}</span>
              </Link>
              {!collapsed && (
                <button
                  type="button"
                  className="workspace-sidebar-group-toggle"
                  aria-label={nav(expandedSections.reports ? 'collapseMenu' : 'expandMenu')}
                  aria-expanded={expandedSections.reports}
                  aria-controls="workspace-sidebar-reports-menu"
                  onClick={() => toggleSection('reports')}
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            {!collapsed && expandedSections.reports && (
              <div id="workspace-sidebar-reports-menu" className="workspace-sidebar-subnav">
                <Link
                  to="/$locale/reports"
                  params={{ locale }}
                  search={{ tab: 'sheets' }}
                  className="workspace-sidebar-sublink"
                  activeOptions={{ exact: true }}
                  activeProps={{
                    className: 'workspace-sidebar-sublink is-active',
                    'aria-current': 'page',
                  }}
                >
                  {nav('sheets')}
                </Link>
                <Link
                  to="/$locale/reports"
                  params={{ locale }}
                  search={{ tab: undefined }}
                  className="workspace-sidebar-sublink"
                  activeOptions={{ exact: true }}
                  activeProps={{
                    className: 'workspace-sidebar-sublink is-active',
                    'aria-current': 'page',
                  }}
                >
                  {nav('dashboardPages')}
                </Link>
              </div>
            )}
          </section>

          <section
            className={`workspace-sidebar-group${sectionActive('/datasource') ? 'is-active' : ''}`}
            aria-label={nav('datasets')}
          >
            <div className="workspace-sidebar-group-row">
              <Link
                to="/$locale/datasource"
                params={{ locale }}
                activeOptions={{ exact: false, includeSearch: false }}
                className="workspace-sidebar-link"
                activeProps={{ className: 'is-active', 'aria-current': 'page' }}
                title={collapsed ? nav('datasets') : undefined}
                aria-label={nav('datasets')}
              >
                <Database size={16} strokeWidth={1.7} aria-hidden="true" />
                <span>{nav('datasets')}</span>
              </Link>
              {!collapsed && (
                <button
                  type="button"
                  className="workspace-sidebar-group-toggle"
                  aria-label={nav(expandedSections.datasets ? 'collapseMenu' : 'expandMenu')}
                  aria-expanded={expandedSections.datasets}
                  aria-controls="workspace-sidebar-datasets-menu"
                  onClick={() => toggleSection('datasets')}
                >
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
              )}
            </div>
            {!collapsed && expandedSections.datasets && (
              <div id="workspace-sidebar-datasets-menu" className="workspace-sidebar-subnav">
                <Link
                  to="/$locale/datasource/mart"
                  params={{ locale }}
                  className="workspace-sidebar-sublink"
                  activeOptions={{ exact: false, includeSearch: false }}
                  activeProps={{
                    className: 'workspace-sidebar-sublink is-active',
                    'aria-current': 'page',
                  }}
                >
                  {nav('marts')}
                </Link>
                <Link
                  to="/$locale/datasource/semantic-layer"
                  params={{ locale }}
                  className="workspace-sidebar-sublink"
                  activeOptions={{ exact: false, includeSearch: false }}
                  activeProps={{
                    className: 'workspace-sidebar-sublink is-active',
                    'aria-current': 'page',
                  }}
                >
                  {nav('semanticLayer')}
                </Link>
              </div>
            )}
          </section>

          <Link
            to="/$locale/cdc-connections"
            params={{ locale }}
            activeOptions={{ exact: false, includeSearch: false }}
            className="workspace-sidebar-link"
            activeProps={{ className: 'is-active', 'aria-current': 'page' }}
            title={collapsed ? studio('cdcConnections') : undefined}
            aria-label={studio('cdcConnections')}
          >
            <Workflow size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{studio('cdcConnections')}</span>
          </Link>
        </nav>
      </div>
    </aside>
  );
};
