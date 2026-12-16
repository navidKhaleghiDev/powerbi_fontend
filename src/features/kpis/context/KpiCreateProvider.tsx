import { useCallback, useMemo, useState } from 'react';

import { KpiCreateContext } from './KpiCreateContext';
import { createEmptyKpiDraft, type KpiCreateDraft } from '../lib/kpi-create-types';

export function KpiCreateProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<KpiCreateDraft>(createEmptyKpiDraft);

  const updateDraft = useCallback((patch: Partial<KpiCreateDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(createEmptyKpiDraft());
  }, []);

  const value = useMemo(
    () => ({ draft, updateDraft, resetDraft }),
    [draft, updateDraft, resetDraft],
  );

  return <KpiCreateContext.Provider value={value}>{children}</KpiCreateContext.Provider>;
}
