import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { KpiCreateHeader } from '@/features/kpis/components/KpiCreateHeader';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import {
  KPI_MOCK_TARGETS,
  kpiColumnsForTable,
  kpiFilterNeedsValue,
  kpiSourceById,
  kpiTableForSource,
} from '@/features/kpis/lib/kpi-create-data';
import { KpiStepper } from '@/features/kpis/molecules/KpiStepper';
import { Button } from '@/shared/ui/atoms/button/button';

export function KpiReviewPage() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const { draft, resetDraft } = useKpiCreate();
  const t = useTranslations('kpiCreate');
  const kpis = useTranslations('kpis');
  const operators = useTranslations('localWorkbook');
  const [created, setCreated] = useState(false);

  const source = kpiSourceById(draft.sourceId) ?? null;
  const table = kpiTableForSource(source, draft.tableName) ?? null;
  const columns = kpiColumnsForTable(table ?? undefined);
  const target = KPI_MOCK_TARGETS.find((item) => item.id === draft.targetId) ?? KPI_MOCK_TARGETS[0];
  const columnLabel = (name: string): string =>
    columns.find((column) => column.name === name)?.label ?? name;
  const filterLabels = draft.filters.map((filter) => {
    const value = filter.value.trim() || (kpiFilterNeedsValue(filter.operator) ? '—' : '');
    return `${columnLabel(filter.column)} ${operators(`filterOperations.${filter.operator}`)} ${value}`;
  });

  if (created) {
    return (
      <section className="min-h-[100%] bg-[var(--surface-muted)] p-6 text-[var(--text-primary)] sm:p-8 lg:p-10">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-8 text-center">
            <span className="mx-auto grid size-14 place-items-center rounded-full bg-[var(--surface-info-subtle)] text-[var(--icon-info)]">
              <CheckCircle2 size={28} aria-hidden="true" />
            </span>
            <h1 className="m-0 mt-4 text-[24px] leading-[1.4] font-semibold text-[var(--text-primary)]">
              {t('demoTitle')}
            </h1>
            <p className="m-2 mx-auto max-w-md text-sm leading-6 text-[var(--text-tertiary)]">
              {t('demoText')}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  resetDraft();
                  void navigate({ to: '/$locale/kpi/new', params: { locale } });
                }}
              >
                {t('startOver')}
              </Button>
              <Button
                type="button"
                onClick={() => void navigate({ to: '/$locale/kpi', params: { locale } })}
              >
                {t('backToIndicators')}
              </Button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-[100%] bg-[var(--surface-muted)] p-6 text-[var(--text-primary)] sm:p-8 lg:p-10">
      <Link
        to="/$locale/kpi/new/data"
        params={{ locale }}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--icon-info)] hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('back')}
      </Link>

      <KpiStepper current={3} />

      <KpiCreateHeader description={t('reviewDescription')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('summaryIndicator')}
            </h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryName')}</dt>
                <dd className="m-0 mt-1 font-medium text-[var(--text-primary)]">
                  {draft.name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryDescription')}</dt>
                <dd className="m-0 mt-1 whitespace-pre-wrap text-[var(--text-secondary)]">
                  {draft.description || '—'}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('summaryData')}
            </h2>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summarySource')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {source?.name ?? '—'} ({draft.sourceType})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryTable')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">{table?.label ?? '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{kpis('dimension')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {columnLabel(draft.dimension) || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{kpis('measure')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {draft.aggregation === 'count'
                    ? kpis('noMeasure')
                    : columnLabel(draft.measure) || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-tertiary)]">{kpis('aggregation')}</dt>
                <dd className="m-0 mt-1 text-[var(--text-secondary)]">
                  {kpis(`aggregations.${draft.aggregation}`)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('summaryFilters')}
            </h2>
            <ul className="mt-3 grid gap-2">
              {filterLabels.length === 0 && (
                <li className="rounded-lg border border-dashed border-[var(--border-default)] px-4 py-4 text-sm text-[var(--text-tertiary)]">
                  {t('noFilters')}
                </li>
              )}
              {filterLabels.map((label) => (
                <li
                  key={label}
                  className="rounded-lg border border-[var(--border-subtle)] px-4 py-3 text-sm text-[var(--text-secondary)]"
                >
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="h-fit space-y-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('summaryTarget')}
            </h2>
            <p className="m-0 mt-2 text-sm font-medium text-[var(--text-primary)]">
              {target?.label}
            </p>
            <p className="m-0 mt-1 text-sm leading-6 text-[var(--text-tertiary)]">
              {target?.description ?? t('targetDescription')}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
            <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
              {t('demoTitle')}
            </h2>
            <p className="m-1 mt-2 text-sm leading-6 text-[var(--text-tertiary)]">
              {t('demoText')}
            </p>
          </div>
        </aside>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-5">
        <Button
          type="button"
          variant="outline"
          onClick={() => void navigate({ to: '/$locale/kpi/new/data', params: { locale } })}
        >
          {t('back')}
        </Button>
        <Button type="button" onClick={() => setCreated(true)}>
          {t('createIndicator')}
        </Button>
      </div>
    </section>
  );
}
