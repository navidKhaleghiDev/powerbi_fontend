import { zodResolver } from '@hookform/resolvers/zod';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { createKpiDraftSchema } from '../lib/kpi-create-schema';
import { createEmptyKpiDraft, type KpiCreateDraft } from '../lib/kpi-create-types';

export function KpiCreateProvider({ children }: { children: React.ReactNode }) {
  const t = useTranslations('kpiCreate');
  const methods = useForm<KpiCreateDraft>({
    resolver: zodResolver(
      createKpiDraftSchema({
        name: t('validationName'),
        source: t('validationSource'),
        measure: t('validationMeasure'),
        filters: t('validationFilters'),
        target: t('validationTarget'),
        period: t('validationPeriod'),
      }),
    ),
    defaultValues: createEmptyKpiDraft(),
    mode: 'onChange',
    shouldUnregister: false,
  });

  return <FormProvider {...methods}>{children}</FormProvider>;
}
