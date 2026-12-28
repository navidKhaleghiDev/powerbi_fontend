import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  useGetIndicatorDetails,
  useGetIndicatorDashboards,
  usePutIndicatorDetails,
  usePostIndicatorDashboard,
  useDeleteIndicatorDashboard,
} from '@/features/kpis/api/indicator-detail-api';
import { KpiCalculationPreview } from '@/features/kpis/components/KpiCalculationPreview';
import { Input } from '@/shared/ui/atoms/input/input';

import type { IndicatorDetailResponse } from '@/features/kpis/api/indicator-api';
import type { KpiAggregation } from '@/features/kpis/api/kpi-api';

interface PropsType {
  indicatorId: number;
  previewOnly?: boolean;
}

export function KpiIndicatorDetails({ indicatorId, previewOnly = false }: PropsType) {
  const t = useTranslations('kpiListing');
  const query = useGetIndicatorDetails(indicatorId);
  if (query.isLoading) return <p role="status">…</p>;
  if (query.isError || !query.data)
    return (
      <div role="alert">
        <p>{t('unavailable')}</p>
        <button type="button" onClick={() => void query.refetch()}>
          {t('retry')}
        </button>
      </div>
    );
  const { indicator, query: result } = query.data;
  return (
    <section className="space-y-5 p-4 text-text-primary sm:p-6">
      {!previewOnly && <h1 className="text-2xl font-semibold">{indicator.title}</h1>}
      {!previewOnly && <p>{indicator.description || t('noDescription')}</p>}
      <KpiCalculationPreview
        title={indicator.title}
        target={indicator.target_value}
        period={indicator.dimensions[0]?.value ?? ''}
        comparison={indicator.dimensions[1]?.value}
        granularity={indicator.granularity}
        result={result}
        isLoading={query.isFetching}
        updatedAt={query.dataUpdatedAt}
        onRefresh={previewOnly ? undefined : () => void query.refetch()}
      />
      {!previewOnly && (
        <>
          <dl className="rounded-lg border border-border-subtle bg-surface-default p-5">
            <dt>{t('source')}</dt>
            <dd>{indicator.table_name ?? indicator.semantic_model ?? '—'}</dd>
            <dt>{t('measure')}</dt>
            <dd>{indicator.measure ?? '—'}</dd>
            <dt>{t('aggregation')}</dt>
            <dd>{indicator.aggregation}</dd>
          </dl>
          <IndicatorActions indicator={indicator} />
        </>
      )}
    </section>
  );
}

function IndicatorActions({ indicator }: { indicator: IndicatorDetailResponse['indicator'] }) {
  const [title, setTitle] = useState(indicator.title);
  const [description, setDescription] = useState(indicator.description ?? '');
  const [target, setTarget] = useState(String(indicator.target_value));
  const [dashboardId, setDashboardId] = useState('');
  const fa = useLocale() === 'fa';
  const dashboards = useGetIndicatorDashboards();
  const update = usePutIndicatorDetails(indicator.id);
  const attach = usePostIndicatorDashboard(indicator.id);
  const detach = useDeleteIndicatorDashboard(indicator.id);
  const inputClass = 'w-full rounded border border-border-subtle bg-surface-default p-2';
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <form
        className="grid gap-3 rounded-lg border border-border-subtle bg-surface-default p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (!title.trim() || target.trim() === '' || !Number.isInteger(Number(target))) return;
          update.mutate({
            title: title.trim(),
            description,
            target_value: Number(target),
            aggregation: indicator.aggregation as KpiAggregation,
            measure: indicator.measure ?? '',
            granularity: indicator.granularity,
            dimensions: indicator.dimensions,
            filters: indicator.filters,
          });
        }}
      >
        <h2 className="font-semibold">{fa ? 'ویرایش شاخص' : 'Edit indicator'}</h2>
        <label>
          {fa ? 'نام' : 'Name'}
          <Input
            className={inputClass}
            value={title}
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </label>
        <label>
          {fa ? 'توضیحات' : 'Description'}
          <textarea
            className={inputClass}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
        <label>
          {fa ? 'هدف' : 'Target'}
          <Input
            className={inputClass}
            type="number"
            step="1"
            min="-2147483648"
            max="2147483647"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            required
          />
        </label>
        <button
          type="submit"
          disabled={update.isPending}
          className="rounded bg-blue-700 p-2 text-white"
        >
          {fa ? 'ذخیره' : 'Save'}
        </button>
        {update.isError && <p role="alert">{fa ? 'ذخیره ناموفق بود.' : 'Save failed.'}</p>}
        {update.isSuccess && <p role="status">{fa ? 'ذخیره شد.' : 'Saved.'}</p>}
      </form>
      <div className="space-y-3 rounded-lg border border-border-subtle bg-surface-default p-5">
        <h2 className="font-semibold">{fa ? 'داشبوردهای مرتبط' : 'Linked dashboards'}</h2>
        {indicator.dashboards.map((dashboard) => (
          <div key={dashboard.id} className="flex justify-between gap-3">
            <span>{dashboard.title}</span>
            <button
              type="button"
              disabled={detach.isPending}
              onClick={() => detach.mutate(dashboard.id)}
            >
              {fa ? 'جدا کردن' : 'Detach'}
            </button>
          </div>
        ))}
        <label>
          {fa ? 'انتخاب داشبورد' : 'Choose dashboard'}
          <select
            className={inputClass}
            value={dashboardId}
            onChange={(e) => setDashboardId(e.target.value)}
          >
            <option value="">—</option>
            {dashboards.data
              ?.filter((item) => !indicator.dashboards.some((linked) => linked.id === item.id))
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
          </select>
        </label>
        <button
          type="button"
          disabled={!dashboardId || attach.isPending}
          onClick={() => attach.mutate(Number(dashboardId))}
        >
          {fa ? 'افزودن به داشبورد' : 'Attach to dashboard'}
        </button>
        {(dashboards.isError || attach.isError || detach.isError) && (
          <p role="alert">{fa ? 'عملیات داشبورد ناموفق بود.' : 'Dashboard action failed.'}</p>
        )}
      </div>
    </div>
  );
}
