import { useNavigate, useParams } from '@tanstack/react-router';
import { useFormContext } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  KEY_INDICATORS,
  usePostIndicator,
  usePostIndicatorPreview,
  type IndicatorQuery,
} from '@/features/kpis/api/indicator-api';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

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
  const payload: IndicatorQuery = {
    ...(draft.sourceType === 'semantic'
      ? { semantic_model: Number(draft.sourceId) }
      : { table_name: draft.tableName }),
    measure: draft.measure,
    aggregation: draft.aggregation,
    ...(draft.aggregation === 'sum' && draft.measureOperator && draft.otherField
      ? { operator: draft.measureOperator, other_field: draft.otherField }
      : {}),
    granularity: draft.granularity,
    dimensions: [draft.period, ...(draft.comparison ? [draft.comparison] : [])].map((value) => ({
      column: draft.dimension,
      value,
    })),
    filters: draft.filters.map((filter) => {
      if (filter.operator === 'is_null' || filter.operator === 'is_not_null')
        return { column: filter.column, operator: filter.operator };
      const convert = (raw: string): string | number | boolean => {
        const value = raw.trim();
        const type = draft.filterTypes[filter.column] ?? '';
        if (/bool/i.test(type)) return value.toLowerCase() === 'true';
        if (/(?:int|float|decimal)/i.test(type)) return Number(value);
        return value;
      };
      return {
        column: filter.column,
        operator: filter.operator,
        value:
          filter.operator === 'in' || filter.operator === 'not_in'
            ? filter.value.split(',').map(convert)
            : convert(filter.value),
      };
    }),
  };
  return (
    <KpiIndicatorLayout
      current={3}
      title={t('createTitle')}
      description={t('reviewDescription')}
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
      {!valid ? (
        <p role="alert">{t('validationSource')}</p>
      ) : (
        <div className="grid gap-6">
          <div>
            <h2 className="font-semibold">{draft.name}</h2>
            <p>{draft.description}</p>
            <p>
              {draft.measure} · {draft.aggregation}
              {draft.measureOperator && draft.otherField && (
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
