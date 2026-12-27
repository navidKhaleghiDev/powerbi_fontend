import { useNavigate, useParams } from '@tanstack/react-router';
import { useFormContext } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  KEY_INDICATORS,
  usePostIndicator,
  usePostIndicatorPreview,
} from '@/features/kpis/api/indicator-api';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { mapIndicatorQuery } from '@/features/kpis/lib/indicator-query.mapper';
import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

// Todo : in this compone that we have in here use the <ContnetLayout/> component for handling this in action in here not another logic

export function KpiReviewPage() {
  const { locale } = useParams({ from: '/$locale' });
  const lang = useLocale();
  const t = useTranslations('kpiCreate');
  const navigate = useNavigate();
  const { handleSubmit, formState } = useFormContext<KpiCreateDraft>();
  const {
    data: previewData,
    isPending: previewPending,
    mutate: previewMutate,
  } = usePostIndicatorPreview();
  const { isPending: createPending, mutate: createMutate } = usePostIndicator();
  const { draft, resetDraft } = useKpiCreate();
  const fa = lang === 'fa';
  const valid = formState.isValid;
  const payload = mapIndicatorQuery(draft);
  return (
    <KpiIndicatorLayout
      current={4}
      title={t('createTitle')}
      description={t('reviewDescription')}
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
        <div className="grid gap-6">
          <div>
            <h2 className="font-semibold">{draft.name}</h2>
            <p>{draft.description}</p>
            <p>
              {draft.measureMode === 'custom' ? draft.customMeasureTitle : draft.measure} ·{' '}
              {draft.aggregation}
              {draft.measureMode === 'standard' && draft.measureOperator && draft.otherField && (
                <span>
                  {' '}
                  · {draft.measureOperator} {draft.otherField}
                </span>
              )}
            </p>
            <p>
              {draft.dimension}: {draft.period}
              {draft.comparison && ` / ${draft.comparison}`}
            </p>
            <p>
              {fa ? 'هدف' : 'Target'}: {draft.targetValue}
            </p>
            <Button
              type="button"
              disabled={previewPending}
              onClick={() =>
                previewMutate(payload, {
                  onSuccess: (result) => {
                    if (!result.success) toast.error(result.message || t('validationSource'));
                  },
                })
              }
            >
              {fa ? 'محاسبه پیش‌نمایش' : 'Calculate preview'}
            </Button>
            {previewData?.success &&
              previewData.x.map((period, index) => (
                <p key={period}>
                  {period}:{' '}
                  {typeof previewData.y[index] === 'number' ||
                  typeof previewData.y[index] === 'string'
                    ? previewData.y[index]
                    : '—'}
                </p>
              ))}
            {previewData?.success && draft.comparison && (
              <p role="status">{t('comparisonUnavailable')}</p>
            )}
          </div>
        </div>
      )}
    </KpiIndicatorLayout>
  );
}
