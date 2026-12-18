import { Outlet, useParams } from '@tanstack/react-router';
import { useEffect } from 'react';

import { Workspace } from '../App';
import { setWorkspaceLocale } from '../locale';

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
