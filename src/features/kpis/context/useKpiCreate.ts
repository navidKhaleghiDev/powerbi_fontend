import { useContext } from 'react';

import { KpiCreateContext } from './KpiCreateContext';

import type { KpiCreateDraft } from '../lib/kpi-create-types';

export function useKpiCreate(): {
  draft: KpiCreateDraft;
  updateDraft: (patch: Partial<KpiCreateDraft>) => void;
  resetDraft: () => void;
} {
  const context = useContext(KpiCreateContext);
  if (!context) throw new Error('useKpiCreate must be used inside KpiCreateProvider');
  return context;
}
