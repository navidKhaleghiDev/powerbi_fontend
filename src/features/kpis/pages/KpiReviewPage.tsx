import { useNavigate, useParams } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  KEY_INDICATORS,
  usePostIndicator,
  useGetIndicatorPreview,
} from '@/features/kpis/api/indicator-api';
import { KpiCalculationPreview } from '@/features/kpis/components/KpiCalculationPreview';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { mapIndicatorQuery } from '@/features/kpis/lib/indicator-query.mapper';
import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

export function KpiReviewPage() {
  const { locale } = useParams({ from: '/$locale' });
  const t = useTranslations('kpiCreate');
  const navigate = useNavigate();
  const { handleSubmit, formState, trigger } = useFormContext<KpiCreateDraft>();
  const { isPending: createPending, mutate: createMutate } = usePostIndicator();
  const { draft, resetDraft } = useKpiCreate();
  const valid = formState.isValid;
  const payload = mapIndicatorQuery(draft);
  const preview = useGetIndicatorPreview(payload, valid);

  useEffect(() => {
    void trigger();
  }, [trigger]);

  return (
    <KpiIndicatorLayout
      current={4}
      title={t('createTitle')}
      footer={
        <KpiCreationFooter
          variant="indicator"
          isFirstStep={false}
          isLastStep
          isSubmitting={createPending}
          isSubmitDisabled={!valid}
          onPrevious={() => void navigate({ to: '/$locale/kpi/new/data', params: { locale } })}
          onCancel={() => void navigate({ to: '/$locale/kpi', params: { locale } })}
          onSubmit={() => {
            void handleSubmit((values) => {
              createMutate(
                {
                  ...payload,
                  title: values.name.trim(),
                  description: values.description,
                  target_value: Number(values.targetValue),
                },
                {
                  onSuccess: (indicator) => {
                    void invalidateQueries(KEY_INDICATORS);
                    resetDraft();
                    void navigate({
                      to: '/$locale/kpi/$kpiId',
                      params: { locale, kpiId: String(indicator.id) },
                    });
                  },
                },
              );
            })();
          }}
        />
      }
    >
      {!valid ? (
        <p role="alert">{t('validationSource')}</p>
      ) : (
        <KpiCalculationPreview
          title={draft.name}
          target={Number(draft.targetValue)}
          period={draft.period}
          comparison={draft.comparison}
          granularity={draft.granularity}
          result={preview.data}
          isDraft
          isLoading={preview.isFetching}
          isError={preview.isError}
          errorMessage={preview.error?.message}
          updatedAt={preview.dataUpdatedAt}
          onRefresh={() => void preview.refetch()}
        />
      )}
    </KpiIndicatorLayout>
  );
}
