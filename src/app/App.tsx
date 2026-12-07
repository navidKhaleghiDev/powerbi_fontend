import { Link, useLocation } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { IntlProvider } from 'use-intl';

import { WorkspaceShell } from '@/app/layouts/app-layout';
import { readWorkspaceLocale } from '@/app/locale';
import { WorkspaceProviders } from '@/app/providers/WorkspaceProviders';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import en from '../../public/locales/en.json';
import fa from '../../public/locales/fa.json';

export const Workspace = ({ children }: { children: React.ReactNode }) => {
  const [locale, setLocale] = useState(readWorkspaceLocale);
  const { pathname } = useLocation();
  const login = pathname === '/login';
  const editor =
    pathname === '/' ||
    pathname === '/reports' ||
    pathname.startsWith('/reports/') ||
    pathname === '/datasource' ||
    pathname.startsWith('/datasource/semantic-layer') ||
    pathname.startsWith('/datasource/mart');
  const messages = locale === 'en' ? en : fa;

  useEffect(() => {
    const update = () => setLocale(readWorkspaceLocale());
    window.addEventListener('control-center:locale-change', update);
    window.addEventListener('storage', update);
    return () => {
      window.removeEventListener('control-center:locale-change', update);
      window.removeEventListener('storage', update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'fa' ? 'rtl' : 'ltr';
    document.title = pathname === '/' ? messages.sidebar.home : messages.workspace.title;
    document.body.className = `workspace-canvas ${locale === 'fa' ? 'font-kalameh' : 'font-sans'}`;
  }, [locale, messages, pathname]);

  return (
    <IntlProvider locale={locale} messages={messages} timeZone="Asia/Tehran">
      <WorkspaceProviders>
        <a
          href="#workspace-content"
          className="sr-only rounded-xl bg-white px-4 py-3 text-blue-700 shadow-lg focus:not-sr-only focus:fixed focus:inset-s-4 focus:top-4 focus:z-50"
        >
          {messages.studio.skipToContent}
        </a>
        {login ? children : <WorkspaceShell editor={editor}>{children}</WorkspaceShell>}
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
    <Link to="/">{en.workspace.title}</Link>
  </main>
);
