import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

import { hasAccessToken } from '@/features/auth/api/auth-api';
import { getKpiAvailableTables } from '@/features/kpis/api/kpi-api';

const subscribeToSession = (listener: () => void) => {
  window.addEventListener('control-center:session-change', listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener('control-center:session-change', listener);
    window.removeEventListener('storage', listener);
  };
};

export const useWorkbookCatalog = ({ enabled = true }: { enabled?: boolean } = {}) => {
  const signedIn = useSyncExternalStore(subscribeToSession, hasAccessToken, () => false);
  const catalog = useQuery({
    queryKey: ['workbook-table-catalog'],
    queryFn: ({ signal }) => getKpiAvailableTables(signal),
    enabled: signedIn && enabled,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  return { signedIn, catalog };
};
