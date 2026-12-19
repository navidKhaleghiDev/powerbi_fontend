import { useMutation, useQuery } from '@tanstack/react-query';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  attachIndicator,
  detachIndicator,
  getIndicator,
  KEY_INDICATOR,
  KEY_INDICATORS,
  updateIndicator,
  type IndicatorDetailResponse,
} from '@/features/kpis/api/indicator-api';
import { listKpiDashboards, type KpiAggregation } from '@/features/kpis/api/kpi-api';
import { Input } from '@/shared/ui/atoms/input/input';

export const Route = createFileRoute('/$locale/kpi/$kpiId')({
  beforeLoad: ({ params }) => {
    // TanStack Router uses this thrown value to render the 404 boundary.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (!/^[1-9]\d*$/.test(params.kpiId)) throw notFound();
  },
  component: IndicatorDetail,
});

// Route files export the route and its component together.
// eslint-disable-next-line react-refresh/only-export-components
function IndicatorDetail() {
  const { kpiId } = Route.useParams();
  const t = useTranslations('kpiListing');
  const query = useQuery({
    queryKey: [...KEY_INDICATOR, kpiId],
    queryFn: ({ signal }) => getIndicator(Number(kpiId), signal),
    meta: { errorPresentation: 'inline' },
  });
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
    <section className="space-y-5 text-text-primary">
      <h1 className="text-2xl font-semibold">{indicator.title}</h1>
      <p>{indicator.description || t('noDescription')}</p>
      <div className="rounded-lg border border-border-subtle bg-surface-default p-5">
        {!result.success && <p role="alert">{result.message || t('unavailable')}</p>}
        {result.success &&
          result.x.map((period, index) => (
            <p key={period}>
              <span>{period}: </span>
              <strong>
                {typeof result.y[index] === 'number' || typeof result.y[index] === 'string'
                  ? result.y[index]
                  : '—'}
              </strong>
            </p>
          ))}
      </div>
      <dl className="rounded-lg border border-border-subtle bg-surface-default p-5">
        <dt>{t('source')}</dt>
        <dd>{indicator.table_name ?? indicator.semantic_model ?? '—'}</dd>
        <dt>{t('measure')}</dt>
        <dd>{indicator.measure ?? '—'}</dd>
        <dt>{t('aggregation')}</dt>
        <dd>{indicator.aggregation}</dd>
      </dl>
      <IndicatorActions indicator={indicator} />
    </section>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
function IndicatorActions({ indicator }: { indicator: IndicatorDetailResponse['indicator'] }) {
  const [title, setTitle] = useState(indicator.title);
  const [description, setDescription] = useState(indicator.description ?? '');
  const [target, setTarget] = useState(String(indicator.target_value));
  const [dashboardId, setDashboardId] = useState('');
  const fa = useLocale() === 'fa';
  const dashboards = useQuery({
    queryKey: ['indicator-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  const refresh = () => {
    void invalidateQueries(KEY_INDICATOR);
    void invalidateQueries(KEY_INDICATORS);
  };
  const update = useMutation({
    mutationFn: updateIndicator.bind(null, indicator.id),
    onSuccess: refresh,
  });
  const attach = useMutation({
    mutationFn: (id: number) => attachIndicator(id, indicator.id),
    onSuccess: refresh,
  });
  const detach = useMutation({
    mutationFn: (id: number) => detachIndicator(id, indicator.id),
    onSuccess: refresh,
  });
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
