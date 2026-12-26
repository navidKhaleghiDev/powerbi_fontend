import { useLocale, useTranslations } from 'use-intl';

import { useGetUserProfile } from '@/features/auth/api/profile-api';
import { useGetSemanticModels } from '@/features/dashboards/api/saved-semantic-models';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

function formatPreviewDate(value: string, locale: string) {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : 'en-CA', {
    timeZone: 'UTC',
    dateStyle: 'medium',
  }).format(date);
}

export function KpiIndicatorPreviewSidebar() {
  const locale = useLocale();
  const t = useTranslations('kpiCreate');
  const kpis = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const { data: profile } = useGetUserProfile();
  const { draft } = useKpiCreate();
  const { data: models } = useGetSemanticModels(
    draft.sourceType === 'semantic' && !!draft.sourceId,
  );
  const sourceName =
    draft.sourceType === 'semantic'
      ? (models?.find((model) => String(model.id) === draft.sourceId)?.title ?? draft.sourceId)
      : draft.tableName;
  const creatorName =
    [profile?.first_name, profile?.last_name].filter(Boolean).join(' ').trim() ||
    profile?.username ||
    t('summaryEmpty');
  const empty = t('summaryEmpty');
  const items = [
    { key: 'name', label: t('summaryName'), value: draft.name.trim() || empty },
    { key: 'creator', label: t('summaryCreator'), value: creatorName },
    {
      key: 'description',
      label: t('summaryDescription'),
      value: draft.description.trim() || empty,
    },
    {
      key: 'sourceType',
      label: t('sourceTitle'),
      value: t(draft.sourceType === 'semantic' ? 'sourceSemantic' : 'tableOrMart'),
    },
    { key: 'source', label: t('summarySource'), value: sourceName.trim() || empty },
    {
      key: 'measure',
      label: t('summaryMeasure'),
      value:
        (draft.measureMode === 'custom' ? draft.customMeasureTitle : draft.measure).trim() || empty,
    },
    ...(draft.measureMode === 'standard' && draft.measureOperator
      ? [
          {
            key: 'calculation',
            label: workbook('measureCalculation'),
            value: `${draft.measureOperator} ${draft.otherField || empty}`,
          },
        ]
      : []),
    {
      key: 'aggregation',
      label: kpis('aggregation'),
      value: kpis(`aggregations.${draft.aggregation}`),
    },
    { key: 'dimension', label: t('dateColumn'), value: draft.dimension.trim() || empty },
    { key: 'granularity', label: t('period'), value: t(`periodNames.${draft.granularity}`) },
    {
      key: 'period',
      label: t('periodStart'),
      value: draft.period ? formatPreviewDate(draft.period, locale) : empty,
    },
    {
      key: 'comparison',
      label: t('comparisonPeriod'),
      value: draft.comparison ? formatPreviewDate(draft.comparison, locale) : empty,
    },
    { key: 'target', label: t('summaryTarget'), value: draft.targetValue.trim() || empty },
  ];

  return (
    <ContentLayout.PreviewSidebar
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      title={t('summaryTitle')}
      aria-label={t('summaryTitle')}
      status={
        <span className="rounded border border-badge-neutral-border-default bg-badge-neutral-bg-default px-2 py-1 text-[10px] font-medium text-badge-neutral-text-default">
          {t('summaryDraft')}
        </span>
      }
      className="lg:col-start-2 lg:row-start-2 lg:max-h-full lg:overflow-y-auto lg:overscroll-contain xl:static xl:top-auto"
    >
      <ContentLayout.PreviewItem title={t('summaryIndicator')}>
        <dl className="space-y-3">
          {items.map((item) => (
            <div key={item.key} className="flex items-start justify-between gap-3 text-xs">
              <dt className="shrink-0 text-text-tertiary">{item.label}</dt>
              <dd
                className={`m-0 min-w-0 text-end font-medium wrap-break-word ${
                  item.key === 'name' && draft.name ? 'text-text-link' : 'text-text-primary'
                } `}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </ContentLayout.PreviewItem>
      <ContentLayout.PreviewItem title={t('summaryFilters')}>
        {draft.filters.length > 0 ? (
          <ul className="space-y-2 text-xs text-text-primary">
            {draft.filters.map((filter) => (
              <li key={filter.id} className="wrap-break-word">
                {filter.column || empty} · {workbook(`filterOperations.${filter.operator}`)}
                {filter.value && ` · ${filter.value}`}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-text-primary">{empty}</p>
        )}
      </ContentLayout.PreviewItem>
    </ContentLayout.PreviewSidebar>
  );
}
