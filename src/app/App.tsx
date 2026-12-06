import { Link, Outlet, useLocation, useParams } from '@tanstack/react-router';
import { useEffect } from 'react';
import { IntlProvider } from 'use-intl';

import { WorkspaceShell } from '@/app/layouts/app-layout';
import { WorkspaceProviders } from '@/app/providers/WorkspaceProviders';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import en from '../../public/locales/en.json';
import fa from '../../public/locales/fa.json';

export const LocaleWorkspace = () => {
  const { locale } = useParams({ from: '/$locale' });
  const { pathname } = useLocation();
  const routePath = pathname.replace(/\/$/, '');
  const login = routePath.endsWith('/login');
  const workbook = [
    `/${locale}/dashboard`,
    `/${locale}/dashboards`,
    `/${locale}/sheets`,
    `/${locale}/datasets`,
    `/${locale}/semantic-layer`,
    `/${locale}/data-platform`,
  ].includes(routePath);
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
        <a
          href="#workspace-content"
          className="sr-only rounded-xl bg-white px-4 py-3 text-blue-700 shadow-lg focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50"
        >
          {messages.studio.skipToContent}
        </a>
        {login ? (
          <Outlet />
        ) : (
          <WorkspaceShell editor={workbook}>
            <Outlet />
          </WorkspaceShell>
        )}
      </WorkspaceProviders>
    </IntlProvider>
  );
};

export const NotFound = () => (
  <main className="app-not-found p-8">
    <EmptyStateIllustration />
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
