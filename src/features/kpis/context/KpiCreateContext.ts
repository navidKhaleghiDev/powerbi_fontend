import { createContext } from 'react';

import type { KpiCreateDraft } from '../lib/kpi-create-types';

export const KpiCreateContext = createContext<{
  draft: KpiCreateDraft;
  updateDraft: (patch: Partial<KpiCreateDraft>) => void;
  resetDraft: () => void;
} | null>(null);
