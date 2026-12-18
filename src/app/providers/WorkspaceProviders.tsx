import { QueryClientProvider } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useEffect, type ReactNode } from 'react';
import { useLocale } from 'use-intl';

import { queryClient } from '@/app/query-client';
import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { ToastViewport } from '@/shared/components/organisms/ToastViewport';
import { TOKEN_CONFIG } from '@/shared/network/config';

function ProfileLoader({ children }: { children: ReactNode }) {
  const pathname = useLocation().pathname;
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  useGetUserProfile(routePath !== '/login');
  return children;
}

export function WorkspaceProviders({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const locale = useLocale();

  useEffect(() => {
    const handleSessionChange = () => {
      queryClient.clear();
      if (!localStorage.getItem(TOKEN_CONFIG.accessTokenKey)) {
        void navigate({
          to: '/$locale/login',
          params: { locale },
          replace: true,
        });
      }
    };

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === null || event.key === TOKEN_CONFIG.accessTokenKey) {
        handleSessionChange();
      }
    };
    window.addEventListener('control-center:session-change', handleSessionChange);
    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('control-center:session-change', handleSessionChange);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [locale, navigate]);

  return (
    <QueryClientProvider client={queryClient}>
      <ProfileLoader>{children}</ProfileLoader>
      <ToastViewport />
    </QueryClientProvider>
  );
}
