import { Link, useLocation } from '@tanstack/react-router';
import { Database, House, LayoutGrid, Workflow } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslations } from 'use-intl';

export const WorkspaceSidebar = () => {
  const studio = useTranslations('studio');
  const nav = useTranslations('sidebar');
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.sidebarCollapsed = String(collapsed);
    return () => {
      delete document.documentElement.dataset.sidebarCollapsed;
    };
  }, [collapsed]);

  const items = [
    { to: '/', label: nav('home'), Icon: House },
    { to: '/reports', label: nav('dashboards'), Icon: LayoutGrid },
    { to: '/datasource', label: nav('datasets'), Icon: Database },
    { to: '/cdc', label: studio('cdcConnections'), Icon: Workflow },
  ] as const;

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
          {items.map(({ to, label, Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: to !== '/reports', includeSearch: false }}
              className={
                to === '/cdc' && pathname === '/connection'
                  ? 'workspace-sidebar-link is-active'
                  : 'workspace-sidebar-link'
              }
              activeProps={{ className: 'is-active', 'aria-current': 'page' }}
              aria-current={to === '/cdc' && pathname === '/connection' ? 'page' : undefined}
              title={collapsed ? label : undefined}
              aria-label={label}
            >
              <Icon size={16} strokeWidth={1.7} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </aside>
  );
};
