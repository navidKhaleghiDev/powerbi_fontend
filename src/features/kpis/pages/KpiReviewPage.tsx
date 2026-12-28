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
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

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
      current={3}
      title={t('createTitle')}
      isBusy={createPending}
      onStepChange={(next) => {
        if (next !== 3 && !createPending) {
          void navigate({
            to: '/$locale/kpi/new',
            params: { locale },
            search: next === 2 ? { step: 'settings' } : {},
          });
        }
      }}
      footer={
        <KpiCreationFooter
          variant="indicator"
          isFirstStep={false}
          isLastStep
          isSubmitting={createPending}
          isSubmitDisabled={!valid}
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
      <ContentLayout.MainContent className="min-h-0 lg:col-start-1 lg:row-start-2 lg:h-full lg:overflow-hidden">
        <ContentLayout.MainContent.Body className="min-h-0 border-0 bg-transparent p-0 sm:p-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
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
            />
          )}
        </ContentLayout.MainContent.Body>
      </ContentLayout.MainContent>
    </KpiIndicatorLayout>
  );
}
