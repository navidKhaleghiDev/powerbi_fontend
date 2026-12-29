import { useLocation } from '@tanstack/react-router';
import { IntlProvider } from 'use-intl';

import { WorkspaceProviders } from '@/app/providers/WorkspaceProviders';

import en from '../locales/en.json';
import fa from '../locales/fa.json';
import { MainLayout } from './layouts/MainLayout';

interface Props {
  children: React.ReactNode;
  locale: 'en' | 'fa';
}

// Todo : this is the configuration for the local in our application refactor them for me
export function Workspace({ children, locale }: Props) {
  const { pathname } = useLocation();
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';
  const login = routePath === '/login';

  return (
    <IntlProvider locale={locale} messages={locale === 'en' ? en : fa} timeZone="Asia/Tehran">
      <WorkspaceProviders>
        {/* Todo : this should have be handel in the root layer not here  */}
        {login ? children : <MainLayout>{children}</MainLayout>}
      </WorkspaceProviders>
    </IntlProvider>
  );
}
