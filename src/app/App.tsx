import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router';
import { useEffect } from 'react';
import { IntlProvider } from 'use-intl';

import { WorkspaceShell } from '@/app/layouts/app-layout';
import { setWorkspaceLocale } from '@/app/locale';
import { WorkspaceProviders } from '@/app/providers/WorkspaceProviders';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import en from '../../public/locales/en.json';
import fa from '../../public/locales/fa.json';

export function Workspace({
  children,
  locale,
}: {
  children: React.ReactNode;
  locale: 'en' | 'fa';
}) {
  const { pathname } = useLocation();
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';
  const login = routePath === '/login';
  const editor =
    routePath === '/' ||
    routePath === '/reports' ||
    routePath.startsWith('/reports/') ||
    routePath === '/datasource' ||
    routePath.startsWith('/datasource/semantic-layer') ||
    routePath.startsWith('/datasource/mart');
  const create = routePath.startsWith('/kpi/new');
  const messages = locale === 'en' ? en : fa;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr';
    document.title = routePath === '/' ? messages.sidebar.home : messages.workspace.title;
    document.body.className = `workspace-canvas ${locale === 'fa' ? 'font-kalameh' : 'font-sans'}`;
  }, [locale, messages, routePath]);

  return (
    <IntlProvider locale={locale} messages={messages} timeZone="Asia/Tehran">
      <WorkspaceProviders>
        <a
          href="#workspace-content"
          className="sr-only rounded-xl bg-white px-4 py-3 text-blue-700 shadow-lg focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50"
        >
          {messages.studio.skipToContent}
        </a>
        {login ? (
          children
        ) : (
          <WorkspaceShell editor={editor} create={create}>
            {children}
          </WorkspaceShell>
        )}
      </WorkspaceProviders>
    </IntlProvider>
  );
}

export function LocaleWorkspace() {
  const { locale } = useParams({ from: '/$locale' });

  useEffect(() => {
    if (locale === 'en' || locale === 'fa') setWorkspaceLocale(locale);
  }, [locale]);

  return (
    <Workspace locale={locale === 'en' ? 'en' : 'fa'}>
      <Outlet />
    </Workspace>
  );
}

export function NotFound() {
  return (
    <main className="app-not-found p-8">
      <EmptyStateIllustration />
      <Typography as="h1" variant={null}>
        404
      </Typography>
      <Link to="/$locale" params={{ locale: 'en' }}>
        {en.workspace.title}
      </Link>
      {' · '}
      <Link to="/$locale" params={{ locale: 'fa' }}>
        {fa.workspace.title}
      </Link>
    </main>
  );
}
