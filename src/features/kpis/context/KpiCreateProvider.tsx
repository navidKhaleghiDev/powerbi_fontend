import { zodResolver } from '@hookform/resolvers/zod';
import { useMemo, type ReactNode } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { createKpiDraftSchema } from '../lib/kpi-create-schema';
import { createEmptyKpiDraft, type KpiCreateDraft } from '../lib/kpi-create-types';

interface Props {
  children: ReactNode;
}

export function KpiCreateProvider({ children }: Props) {
  const t = useTranslations('kpiCreate');
  const schema = useMemo(
    () =>
      createKpiDraftSchema({
        name: t('validationName'),
        source: t('validationSource'),
        measure: t('validationMeasure'),
        filters: t('validationFilters'),
        target: t('validationTarget'),
        period: t('validationPeriod'),
      }),
    [t],
  );
  const methods = useForm<KpiCreateDraft>({
    resolver: zodResolver(schema),
    defaultValues: createEmptyKpiDraft(),
    mode: 'onChange',
    shouldUnregister: false,
  });

  return <FormProvider {...methods}>{children}</FormProvider>;
}
