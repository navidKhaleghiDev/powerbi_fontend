import { useId } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  indicatorChange,
  indicatorNumber,
  indicatorPeriodKey,
  indicatorPeriodValue,
} from '@/features/kpis/lib/indicator-preview';
import { formatExactValue } from '@/shared/lib/format-exact-value';
import { formatSolarPeriod } from '@/shared/lib/solar-calendar';
import { Button } from '@/shared/ui/atoms/button/button';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import type { IndicatorGranularity, IndicatorResult } from '../api/types';

interface Props {
  title: string;
  target: number;
  period: string;
  comparison?: string;
  granularity: IndicatorGranularity;
  result?: IndicatorResult;
  isDraft?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  errorMessage?: string;
  updatedAt?: number;
  onRefresh?: () => void;
}

const BADGE_CLASS = 'inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium';

function formatPeriod(value: string, granularity: IndicatorGranularity, locale: string) {
  const key = indicatorPeriodKey(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return value;
  return formatSolarPeriod(
    granularity === 'year' ? key.slice(0, 4) : granularity === 'month' ? key.slice(0, 7) : key,
    granularity,
    locale,
  );
}

export function KpiCalculationPreview({
  title,
  target,
  period,
  comparison = '',
  granularity,
  result,
  isDraft = false,
  isLoading = false,
  isError = false,
  errorMessage,
  updatedAt,
  onRefresh,
}: Props) {
  const headingId = useId();
  const locale = useLocale();
  const t = useTranslations('kpiPreview');
  const empty = t('unavailable');
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const currentValue = indicatorPeriodValue(result, period);
  const comparisonValue = indicatorPeriodValue(result, comparison);
  const change =
    period && indicatorPeriodKey(period) !== indicatorPeriodKey(comparison)
      ? indicatorChange(currentValue, comparisonValue)
      : undefined;
  const failed = isError || result?.success === false;
  const ready = !isLoading && !failed;
  const targetReached = currentValue !== undefined && currentValue >= target;
  const rows = result?.success
    ? result.x
        .map((label, index) => {
          const raw = result.y[index];
          return {
            label,
            key: indicatorPeriodKey(label),
            value: indicatorNumber(raw),
            display:
              typeof raw === 'number' || typeof raw === 'string'
                ? formatExactValue(raw, locale)
                : empty,
          };
        })
        .sort((a, b) => a.key.localeCompare(b.key))
    : [];
  const currentDisplay =
    rows.find((row) => row.key === indicatorPeriodKey(period))?.display ?? empty;
  const comparisonDisplay =
    rows.find((row) => row.key === indicatorPeriodKey(comparison))?.display ?? empty;
  const details = [
    {
      key: 'currentPeriod',
      label: t('currentPeriod'),
      value: period ? formatPeriod(period, granularity, locale) : empty,
    },
    {
      key: 'comparisonPeriod',
      label: t('comparisonPeriod'),
      value: comparison ? formatPeriod(comparison, granularity, locale) : t('notSelected'),
    },
    {
      key: 'comparisonValue',
      label: t('comparisonValue'),
      value: ready && comparisonValue !== undefined ? comparisonDisplay : empty,
    },
    { key: 'sourceUpdated', label: t('sourceUpdated'), value: empty },
    {
      key: 'receivedAt',
      label: t('receivedAt'),
      value:
        ready && result?.success && updatedAt
          ? new Intl.DateTimeFormat(locale === 'fa' ? 'fa-IR-u-ca-persian' : 'en', {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(updatedAt)
          : empty,
    },
  ];

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isLoading}
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      className="min-w-0 space-y-4 rounded-lg border border-border-subtle bg-surface-default p-4 text-text-primary sm:p-6"
    >
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-2">
          <Typography as="h2" id={headingId} variant="h4">
            {t('title')}
          </Typography>
          <Typography className="text-text-secondary">{t('description')}</Typography>
        </div>
        <div className="flex items-center gap-3">
          {isDraft && (
            <span
              className={`${BADGE_CLASS} border-badge-neutral-border-default bg-badge-neutral-bg-default text-badge-neutral-text-default`}
            >
              {t('draft')}
            </span>
          )}
          {onRefresh && (
            <Button type="button" variant="outline" disabled={isLoading} onClick={onRefresh}>
              {t('refresh')}
            </Button>
          )}
        </div>
      </header>

      {isLoading && (
        <p role="status" className="text-sm text-text-secondary">
          {t('loading')}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-sm text-text-danger">
          {errorMessage || result?.message || t('error')}
        </p>
      )}
      {ready && result?.success && rows.length === 0 && (
        <p role="status" className="text-sm text-text-secondary">
          {t('empty')}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-6 rounded-md border border-border-subtle bg-surface-subtle px-5 py-4 sm:px-6">
        <div className="min-w-0 space-y-2">
          <Typography variant="body1Semi" className="wrap-break-word">
            {title}
          </Typography>
          <div className="flex flex-wrap items-center gap-3">
            <strong
              className="text-[28px] leading-snug font-semibold tabular-nums"
              aria-label={t('currentValue')}
            >
              {ready && currentValue !== undefined ? currentDisplay : empty}
            </strong>
            {ready && change !== undefined && (
              <span
                className={`${BADGE_CLASS} border-badge-neutral-border-default bg-badge-neutral-bg-default text-badge-neutral-text-default`}
              >
                {t(change > 0 ? 'increase' : change < 0 ? 'decrease' : 'unchanged', {
                  percent: number.format(Math.abs(change)),
                })}
              </span>
            )}
          </div>
        </div>
        <div className="space-y-2 text-start">
          <Typography className="text-text-secondary">
            {t('target', { value: number.format(target) })}
          </Typography>
          {ready && currentValue !== undefined && (
            <span
              className={`${BADGE_CLASS} ${targetReached ? 'border-badge-success-border-default bg-badge-success-bg-default text-badge-success-text-default' : 'border-badge-warning-border-default bg-badge-warning-bg-default text-badge-warning-text-default'}`}
            >
              {t(targetReached ? 'targetReached' : 'targetNotReached')}
            </span>
          )}
        </div>
      </div>

      <div className="grid min-w-0 gap-4 md:grid-cols-2">
        <section className="min-w-0 rounded-md border border-border-subtle px-5 py-4">
          <Typography as="h3" variant="h5" className="mb-3">
            {t('periodDetails')}
          </Typography>
          <dl className="divide-y divide-border-subtle text-sm">
            {details.map((item) => (
              <div
                key={item.key}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-2"
              >
                <dt className="text-text-secondary">{item.label}</dt>
                <dd className="m-0 min-w-0 text-end font-medium wrap-break-word tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="flex min-w-0 flex-col rounded-md border border-border-subtle px-5 py-4">
          <Typography as="h3" variant="h5" className="mb-3">
            {t('trend', { period: t(`periods.${granularity}`) })}
          </Typography>
          {ready && rows.some((row) => row.value !== undefined) ? (
            <KpiPreviewTrend
              rows={rows}
              currentPeriod={indicatorPeriodKey(period)}
              granularity={granularity}
            />
          ) : (
            <p className="my-auto py-12 text-center text-sm text-text-tertiary">
              {isLoading ? t('loading') : t('empty')}
            </p>
          )}
        </section>
      </div>
    </section>
  );
}

interface TrendProps {
  rows: { label: string; key: string; value: number | undefined; display: string }[];
  currentPeriod: string;
  granularity: IndicatorGranularity;
}

function KpiPreviewTrend({ rows, currentPeriod, granularity }: TrendProps) {
  const locale = useLocale();
  const t = useTranslations('kpiPreview');
  const values = rows.flatMap((row) => (row.value === undefined ? [] : [row.value]));
  const min = Math.min(0, ...values);
  const max = Math.max(0, ...values);
  const range = max - min || 1;
  const baseline = 150 - ((0 - min) / range) * 136;
  const columnWidth = 600 / rows.length;
  const barWidth = Math.min(40, columnWidth * 0.6);

  return (
    <figure className="m-0 mt-auto min-w-0">
      <svg
        viewBox="0 0 600 180"
        className="h-44 w-full"
        role="img"
        aria-label={t('trend', { period: t(`periods.${granularity}`) })}
      >
        {min < 0 && (
          <line x1="0" x2="600" y1={baseline} y2={baseline} className="stroke-border-default" />
        )}
        {rows.map((row, index) => {
          if (row.value === undefined) return null;
          const y = 150 - ((row.value - min) / range) * 136;
          return (
            <rect
              key={row.key}
              x={columnWidth * index + (columnWidth - barWidth) / 2}
              y={Math.min(y, baseline)}
              width={barWidth}
              height={Math.max(Math.abs(baseline - y), 1)}
              rx="2"
              className={
                row.key === currentPeriod ? 'fill-[var(--chart-1)]' : 'fill-[var(--chart-muted)]'
              }
            >
              <title>
                {formatPeriod(row.label, granularity, locale)}: {row.display}
              </title>
            </rect>
          );
        })}
      </svg>
      <div dir="ltr" className="flex gap-2 text-center text-xs text-text-secondary">
        {rows.map((row) => (
          <span
            key={row.key}
            className="min-w-0 flex-1 wrap-break-word"
            dir={locale === 'fa' ? 'rtl' : 'ltr'}
          >
            {formatPeriod(row.label, granularity, locale)}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>{t('dataTable')}</caption>
        <thead>
          <tr>
            <th scope="col">{t('period')}</th>
            <th scope="col">{t('value')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>
              <th scope="row">{formatPeriod(row.label, granularity, locale)}</th>
              <td>{row.value === undefined ? t('unavailable') : row.display}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
