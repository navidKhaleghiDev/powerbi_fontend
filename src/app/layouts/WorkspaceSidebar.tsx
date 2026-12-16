import { Link, useParams } from '@tanstack/react-router';
import { ChevronDown, Database, House, LayoutGrid, BarChart3, Users, Workflow } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslations } from 'use-intl';

export function WorkspaceSidebar() {
  const studio = useTranslations('studio');
  const nav = useTranslations('sidebar');
  const { locale } = useParams({ from: '/$locale' });
  const [collapsed, setCollapsed] = useState(false);
  const [expandedSections, setExpandedSections] = useState({ reports: true, datasets: true });

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(collapsed);
    return () => {
      delete document.documentElement.dataset.sidebarCollapsed;
    };
  }, [collapsed]);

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

          <section className="workspace-sidebar-group" aria-label={nav('dashboards')}>
            <button
              type="button"
              className="workspace-sidebar-group-row workspace-sidebar-link"
              aria-label={nav('dashboards')}
              aria-expanded={!collapsed && expandedSections.reports}
              aria-controls={collapsed ? undefined : 'workspace-sidebar-reports-menu'}
              title={collapsed ? nav('dashboards') : undefined}
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false);
                  setExpandedSections((sections) => ({ ...sections, reports: true }));
                } else {
                  toggleSection('reports');
                }
              }}
            >
              <LayoutGrid size={16} strokeWidth={1.7} aria-hidden="true" />
              <span>{nav('dashboards')}</span>
              {!collapsed && (
                <ChevronDown
                  className="workspace-sidebar-group-chevron"
                  size={14}
                  aria-hidden="true"
                />
              )}
            </button>
            {!collapsed && (
              <div
                id="workspace-sidebar-reports-menu"
                className="workspace-sidebar-subnav-panel"
                data-expanded={expandedSections.reports}
                inert={!expandedSections.reports}
              >
                <div className="workspace-sidebar-subnav">
                  <Link
                    to="/$locale/reports/sheet"
                    params={{ locale }}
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
                    to="/$locale/reports/dashboard"
                    params={{ locale }}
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
              </div>
            )}
          </section>

          <section className="workspace-sidebar-group" aria-label={nav('datasets')}>
            <button
              type="button"
              className="workspace-sidebar-group-row workspace-sidebar-link"
              aria-label={nav('datasets')}
              aria-expanded={!collapsed && expandedSections.datasets}
              aria-controls={collapsed ? undefined : 'workspace-sidebar-datasets-menu'}
              title={collapsed ? nav('datasets') : undefined}
              onClick={() => {
                if (collapsed) {
                  setCollapsed(false);
                  setExpandedSections((sections) => ({ ...sections, datasets: true }));
                } else {
                  toggleSection('datasets');
                }
              }}
            >
              <Database size={16} strokeWidth={1.7} aria-hidden="true" />
              <span>{nav('datasets')}</span>
              {!collapsed && (
                <ChevronDown
                  className="workspace-sidebar-group-chevron"
                  size={14}
                  aria-hidden="true"
                />
              )}
            </button>
            {!collapsed && (
              <div
                id="workspace-sidebar-datasets-menu"
                className="workspace-sidebar-subnav-panel"
                data-expanded={expandedSections.datasets}
                inert={!expandedSections.datasets}
              >
                <div className="workspace-sidebar-subnav">
                  <Link
                    to="/$locale/datasource/mart"
                    params={{ locale }}
                    target="_blank"
                    rel="noopener noreferrer"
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
                    target="_blank"
                    rel="noopener noreferrer"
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
              </div>
            )}
          </section>

          <Link
            to="/$locale/kpi"
            params={{ locale }}
            activeOptions={{ exact: false }}
            className="workspace-sidebar-link"
            activeProps={{ className: 'is-active', 'aria-current': 'page' }}
            title={collapsed ? nav('indicators') : undefined}
            aria-label={nav('indicators')}
          >
            <BarChart3 size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{nav('indicators')}</span>
          </Link>

          <Link
            to="/$locale/users"
            params={{ locale }}
            activeOptions={{ exact: false }}
            className="workspace-sidebar-link"
            activeProps={{ className: 'is-active', 'aria-current': 'page' }}
            title={collapsed ? nav('users') : undefined}
            aria-label={nav('users')}
          >
            <Users size={16} strokeWidth={1.7} aria-hidden="true" />
            <span>{nav('users')}</span>
          </Link>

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
}
