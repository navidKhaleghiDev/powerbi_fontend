import { useFormContext, useWatch } from 'react-hook-form';

import { createEmptyKpiDraft, type KpiCreateDraft } from '../lib/kpi-create-types';

export function useKpiCreate(): {
  draft: KpiCreateDraft;
  updateDraft: (patch: Partial<KpiCreateDraft>) => void;
  resetDraft: () => void;
} {
  const { control, getValues, setValue, reset } = useFormContext<KpiCreateDraft>();
  useWatch({ control });
  const draft = getValues();

  function updateDraft(patch: Partial<KpiCreateDraft>) {
    for (const [key, value] of Object.entries(patch)) {
      setValue(key as keyof KpiCreateDraft, value, {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  }

  function resetDraft() {
    reset(createEmptyKpiDraft());
  }

  return { draft, updateDraft, resetDraft };
}
