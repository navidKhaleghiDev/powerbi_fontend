import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router';
import { useEffect } from 'react';
import { IntlProvider } from 'use-intl';

import { WorkspaceShell } from '@/app/layouts/app-layout';
import { PageTransition } from '@/app/layouts/PageTransition';
import { WorkspaceProviders } from '@/app/providers/WorkspaceProviders';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import en from '../../public/locales/en.json';
import fa from '../../public/locales/fa.json';

export const LocaleWorkspace = () => {
  const { locale } = useParams({ from: '/$locale' });
  const { pathname } = useLocation();
  const routePath = pathname.replace(/\/$/, '');
  const login = routePath.endsWith('/login');
  const workbook = routePath === `/${locale}/dashboard`;
  const messages = locale === 'en' ? en : fa;

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr';
    document.title = messages.workspace.title;
    document.body.className = `workspace-canvas ${locale === 'fa' ? 'font-kalameh' : 'font-sans'}`;
  }, [locale, messages]);

  return (
    <IntlProvider locale={locale} messages={messages} timeZone="Asia/Tehran">
      <WorkspaceProviders>
        <PageTransition />
        <a
          href="#workspace-content"
          className="sr-only rounded-xl bg-white px-4 py-3 text-blue-700 shadow-lg focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50"
        >
          {messages.studio.skipToContent}
        </a>
        {login ? (
          <Outlet />
        ) : workbook ? (
          <main id="workspace-content" className="netbi-editor-main" tabIndex={-1}>
            <Outlet />
          </main>
        ) : (
          <WorkspaceShell>
            <Outlet />
          </WorkspaceShell>
        )}
      </WorkspaceProviders>
    </IntlProvider>
  );
};

export const NotFound = () => (
  <main className="p-8">
    <Typography as="h1" variant={null}>
      404
    </Typography>
    <Link to="/$locale/dashboard" params={{ locale: 'fa' }}>
      {fa.workspace.title}
    </Link>
    {' · '}
    <Link to="/$locale/dashboard" params={{ locale: 'en' }}>
      {en.workspace.title}
    </Link>
  </main>
);
