import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, Database, Boxes } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { KpiCreateHeader } from '@/features/kpis/components/KpiCreateHeader';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import {
  KPI_MOCK_TARGETS,
  kpiColumnsForTable,
  kpiFilterNeedsValue,
  kpiSourceById,
  kpiSourcesForType,
  kpiTableForSource,
  kpiTablePatch,
  kpiAggregations,
  kpiSourcePatch,
  type KpiSourceType,
} from '@/features/kpis/lib/kpi-create-data';
import { KpiFilterBuilder } from '@/features/kpis/molecules/KpiFilterBuilder';
import { KpiStepper } from '@/features/kpis/molecules/KpiStepper';
import { Button } from '@/shared/ui/atoms/button/button';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { SegmentedTabs } from '@/shared/ui/molecules/segmented-tabs/segmented-tabs';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

export function KpiDataTargetPage() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const { draft, updateDraft } = useKpiCreate();
  const t = useTranslations('kpiCreate');
  const kpis = useTranslations('kpis');
  const [error, setError] = useState<string | null>(null);

  const sources = kpiSourcesForType(draft.sourceType);
  const source = kpiSourceById(draft.sourceId) ?? sources[0] ?? null;
  const table = kpiTableForSource(source, draft.tableName) ?? source?.tables[0];
  const columns = kpiColumnsForTable(table);
  const target = KPI_MOCK_TARGETS.find((item) => item.id === draft.targetId) ?? KPI_MOCK_TARGETS[0];
  const measureColumns =
    draft.aggregation === 'sum' || draft.aggregation === 'avg'
      ? columns.filter((column) => /^(?:U?Int\d+|Float\d+|Decimal(?:\d+)?\()/i.test(column.type))
      : columns;

  const changeSourceType = (type: KpiSourceType) => {
    const nextSource = kpiSourcesForType(type)[0];
    updateDraft(kpiSourcePatch(type, nextSource?.id ?? ''));
    setError(null);
  };

  const changeSource = (sourceId: string) => {
    updateDraft(kpiSourcePatch(draft.sourceType, sourceId));
    setError(null);
  };

  const changeTable = (tableName: string) => {
    updateDraft(kpiTablePatch(source, tableName));
    setError(null);
  };

  const changeAggregation = (value: string) => {
    const aggregation = value as KpiCreateDraft['aggregation'];
    updateDraft({
      aggregation,
      measure: aggregation === 'count' ? '' : draft.measure,
    });
    setError(null);
  };

  const goReview = () => {
    if (!source || !draft.tableName || !draft.dimension) {
      setError(t('validationSource'));
      return;
    }
    if (draft.aggregation !== 'count' && !draft.measure) {
      setError(t('validationMeasure'));
      return;
    }
    const incompleteFilter = draft.filters.some(
      (filter) =>
        filter.column !== '' && kpiFilterNeedsValue(filter.operator) && !filter.value.trim(),
    );
    if (incompleteFilter) {
      setError(t('validationFilters'));
      return;
    }
    void navigate({ to: '/$locale/kpi/new/review', params: { locale } });
  };

  return (
    <section className="min-h-[100%] bg-[var(--surface-muted)] p-6 text-[var(--text-primary)] sm:p-8 lg:p-10">
      <Link
        to="/$locale/kpi/new"
        params={{ locale }}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--icon-info)] hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('back')}
      </Link>

      <KpiStepper current={2} />

      <KpiCreateHeader description={t('dataDescription')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5 sm:p-6">
          <SegmentedTabs
            ariaLabel={t('sourceTitle')}
            idPrefix="kpi-source"
            value={draft.sourceType}
            onValueChange={changeSourceType}
            tabs={[
              {
                value: 'mart',
                label: t('sourceMarts'),
                icon: <Database size={16} aria-hidden="true" />,
              },
              {
                value: 'semantic',
                label: t('sourceSemantic'),
                icon: <Boxes size={16} aria-hidden="true" />,
              },
            ]}
          />

          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <label htmlFor="kpi-source">{t('sourceTitle')}</label>
              <SelectField id="kpi-source" value={draft.sourceId} onValueChange={changeSource}>
                <SelectOption value="">{t('chooseSource')}</SelectOption>
                {sources.map((item) => (
                  <SelectOption key={item.id} value={item.id}>
                    {item.name}
                  </SelectOption>
                ))}
              </SelectField>
            </div>

            <div className="grid gap-2">
              <label htmlFor="kpi-table">{kpis('table')}</label>
              <SelectField
                id="kpi-table"
                value={draft.tableName}
                onValueChange={changeTable}
                disabled={!source}
              >
                <SelectOption value="">{t('chooseTable')}</SelectOption>
                {(source?.tables ?? []).map((item) => (
                  <SelectOption key={item.name} value={item.name}>
                    {item.label}
                  </SelectOption>
                ))}
              </SelectField>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="grid gap-2">
              <label htmlFor="kpi-dimension">{kpis('dimension')}</label>
              <SelectField
                id="kpi-dimension"
                value={draft.dimension}
                onValueChange={(value) => {
                  updateDraft({ dimension: value });
                  setError(null);
                }}
                disabled={columns.length === 0}
              >
                <SelectOption value="">{kpis('choose')}</SelectOption>
                {columns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.label}
                  </SelectOption>
                ))}
              </SelectField>
            </div>

            <div className="grid gap-2">
              <label htmlFor="kpi-measure">{kpis('measure')}</label>
              <SelectField
                id="kpi-measure"
                value={draft.aggregation === 'count' ? '' : draft.measure}
                onValueChange={(value) => {
                  updateDraft({ measure: value });
                  setError(null);
                }}
                disabled={draft.aggregation === 'count' || columns.length === 0}
              >
                <SelectOption value="">
                  {draft.aggregation === 'count' ? kpis('noMeasure') : kpis('choose')}
                </SelectOption>
                {measureColumns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.label}
                  </SelectOption>
                ))}
              </SelectField>
            </div>

            <div className="grid gap-2">
              <label htmlFor="kpi-aggregation">{kpis('aggregation')}</label>
              <SelectField
                id="kpi-aggregation"
                value={draft.aggregation}
                onValueChange={changeAggregation}
              >
                {kpiAggregations.map((aggregation) => (
                  <SelectOption key={aggregation} value={aggregation}>
                    {kpis(`aggregations.${aggregation}`)}
                  </SelectOption>
                ))}
              </SelectField>
            </div>
          </div>

          <KpiFilterBuilder
            columns={columns}
            filters={draft.filters}
            onChange={(filters) => {
              updateDraft({ filters });
              setError(null);
            }}
          />
        </div>

        <aside className="h-fit space-y-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('targetTitle')}
            </h2>
            <div className="mt-3 grid gap-2">
              <label htmlFor="kpi-target">{t('chooseTarget')}</label>
              <SelectField
                id="kpi-target"
                value={draft.targetId}
                onValueChange={(value) => {
                  updateDraft({ targetId: value });
                  setError(null);
                }}
              >
                <SelectOption value="">{t('chooseTarget')}</SelectOption>
                {KPI_MOCK_TARGETS.map((item) => (
                  <SelectOption key={item.id} value={item.id}>
                    {item.label}
                  </SelectOption>
                ))}
              </SelectField>
            </div>
            <p className="m-0 mt-3 text-sm leading-6 text-[var(--text-tertiary)]">
              {target?.description ?? t('targetDescription')}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('summaryTitle')}
            </h2>
            <dl className="mt-4 grid gap-3 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summarySource')}</dt>
                <dd className="m-0 mt-1 font-medium text-[var(--text-primary)]">
                  {source?.name ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryTable')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">{table?.label ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryFields')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {kpis('dimension')}:{' '}
                  {table?.columns.find((item) => item.name === draft.dimension)?.label ?? '—'}
                  <br />
                  {kpis('measure')}:{' '}
                  {draft.aggregation === 'count'
                    ? kpis('noMeasure')
                    : (table?.columns.find((item) => item.name === draft.measure)?.label ?? '—')}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryFilters')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {draft.filters.length > 0 ? String(draft.filters.length) : t('noFilters')}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-[var(--surface-danger-subtle)] bg-[var(--surface-danger-subtle)] px-4 py-3 text-sm text-[var(--text-danger)]"
        >
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
        <Button
          type="button"
          variant="outline"
          onClick={() => void navigate({ to: '/$locale/kpi/new', params: { locale } })}
        >
          {t('back')}
        </Button>
        <Button type="button" onClick={goReview}>
          {t('review')}
        </Button>
      </div>
    </section>
  );
}
