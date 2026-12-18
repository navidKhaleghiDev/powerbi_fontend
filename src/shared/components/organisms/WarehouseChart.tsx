import { Chart } from '@highcharts/react';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { formatExactValue } from '@/shared/lib/format-exact-value';
import '@/shared/lib/highcharts';

import type Highcharts from 'highcharts';

interface Props {
  kind: 'bar' | 'horizontalBar' | 'line' | 'pie' | 'radar' | 'heatmap';
  title: string;
  rows: Record<string, string | number | null>[];
  showValues?: boolean;
  dashboard?: boolean;
  chartColor?: string;
  categoryColors?: string[];
  onSelectValue?: (value: string) => void;
}

function chartTokens() {
  const styles = getComputedStyle(document.body);

  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;

  return {
    series: [1, 2, 3, 4, 5, 6].map((n) => read(`--chart-${n}`, '#3656c6')),
    text: read('--chart-muted', '#64748b'),
    foreground: read('--chart-foreground', '#202d42'),
    grid: read('--chart-grid', '#e2e8f0'),
    border: read('--chart-border', '#e2e8f0'),
    surface: read('--chart-surface', '#ffffff'),
  };
}

export function WarehouseChart({
  kind,
  title,
  rows,
  showValues = true,
  dashboard = false,
  chartColor,
  categoryColors,
  onSelectValue,
}: Props) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasHeight, setCanvasHeight] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!dashboard || !canvas) return;

    const observer = new ResizeObserver(([entry]) => {
      setCanvasHeight(Math.round(entry.contentRect.height));
    });

    observer.observe(canvas);

    return () => observer.disconnect();
  }, [dashboard]);

  const locale = useLocale();
  const t = useTranslations('studio');

  const tokens = dashboard
    ? {
        ...chartTokens(),
        text: '#607394',
        foreground: '#142a50',
        grid: '#e5eaf1',
        border: '#dce5f2',
        surface: '#ffffff',
      }
    : chartTokens();

  const labels = rows.map((row) => String(row.label ?? t('allRows')));

  const values = rows.map((row) => {
    if (row.value === null || row.value === undefined || row.value === '') {
      return null;
    }

    const value = Number(row.value);

    return Number.isFinite(value) ? value : null;
  });

  const color = chartColor ?? tokens.series[0];
  const colors = categoryColors ?? tokens.series;

  const compact = new Intl.NumberFormat(locale, {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  const hasDistribution =
    values.every((value) => value !== null && value >= 0) &&
    values.some((value) => value !== null && value > 0);

  const seriesType =
    kind === 'horizontalBar'
      ? 'bar'
      : kind === 'bar'
        ? 'column'
        : kind === 'pie'
          ? 'pie'
          : kind === 'heatmap'
            ? 'heatmap'
            : 'line';

  const points = values.map((value, index) => ({
    name: labels[index],
    y: value,
    color: kind === 'pie' ? colors[index % colors.length] : undefined,
  }));

  const options: Highcharts.Options = {
    chart: {
      type: seriesType,
      polar: kind === 'radar',
      backgroundColor: dashboard ? '#ffffff' : 'transparent',
      height: dashboard ? canvasHeight || 180 : 360,
      spacing: [12, 12, 12, 12],
      animation: false,
      style: {
        fontFamily: 'inherit',
      },
    },

    title: {
      text: '',
    },

    credits: {
      enabled: false,
    },

    accessibility: {
      enabled: true,
      description: title,
    },

    colors,

    legend: {
      enabled: false,
    },

    xAxis: {
      categories: labels,
      lineColor: tokens.border,
      tickLength: 0,
      labels: {
        style: {
          color: tokens.text,
          fontSize: dashboard ? '10px' : '12px',
        },
        autoRotation: [0],
      },
    },

    yAxis: {
      title: {
        text: undefined,
      },
      min: kind === 'radar' ? 0 : undefined,
      gridLineColor: tokens.grid,
      labels: {
        style: {
          color: tokens.text,
        },
        formatter() {
          return compact.format(Number(this.value));
        },
      },
      opposite: locale === 'fa' && kind !== 'horizontalBar',
    },

    tooltip: {
      enabled: true,
      backgroundColor: tokens.surface,
      borderColor: 'transparent',
      borderRadius: 12,
      shadow: true,
      style: {
        color: tokens.foreground,
      },
      formatter() {
        return `${this.key}: ${formatExactValue(this.y, locale)}`;
      },
    },

    plotOptions: {
      series: {
        animation: false,
        point: {
          events: {
            click() {
              onSelectValue?.(String(this.name ?? this.category));
            },
          },
        },
      },

      column: {
        color,
        borderWidth: 0,
        borderRadius: 8,
        maxPointWidth: 32,
        dataLabels: {
          enabled: showValues && !dashboard,
        },
      },

      bar: {
        color,
        borderWidth: 0,
        borderRadius: 8,
        maxPointWidth: 32,
        dataLabels: {
          enabled: showValues && !dashboard,
        },
      },

      line: {
        color,
        lineWidth: 2,
        marker: {
          enabled: kind === 'radar' || !dashboard,
          radius: 3,
        },
      },

      pie: {
        innerSize: '68%',
        borderWidth: 3,
        borderColor: tokens.surface,
        borderRadius: 5,
        dataLabels: {
          enabled: dashboard,
          formatter() {
            return `${this.name}: ${compact.format(this.y ?? 0)}`;
          },
        },
      },
    },

    responsive: {
      rules: [
        {
          condition: {
            maxWidth: 400,
          },
          chartOptions: {
            chart: {
              spacing: [8, 8, 8, 8],
            },
            plotOptions: {
              pie: {
                dataLabels: {
                  distance: 8,
                  style: {
                    fontSize: '9px',
                  },
                },
              },
            },
            xAxis: {
              labels: {
                autoRotation: [-45],
              },
            },
          },
        },
      ],
    },

    series:
      kind === 'heatmap'
        ? [
            {
              type: 'heatmap',
              name: title,
              data: values.map((value, index) => [index, 0, value ?? 0]),
              borderWidth: 2,
              borderColor: tokens.surface,
            },
          ]
        : ([
            {
              type: seriesType,
              name: title,
              data: points,
              color,
            },
          ] as Highcharts.SeriesOptionsType[]),
  };

  return (
    <div className={dashboard ? undefined : 'space-y-4'}>
      <div
        ref={canvasRef}
        className="workspace-chart-canvas relative w-full min-w-0"
        role="img"
        aria-label={title}
        dir={locale === 'fa' ? 'rtl' : 'ltr'}
      >
        {kind === 'pie' && !hasDistribution ? (
          <p
            role="status"
            className="flex h-64 items-center justify-center rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-600"
          >
            {t('charts.noDistribution')}
          </p>
        ) : (
          <Chart options={options} />
        )}
      </div>

      {kind === 'pie' && hasDistribution && !dashboard && (
        <ul
          aria-label={t('charts.categories')}
          className="flex max-h-35 flex-wrap justify-center gap-x-3.5 gap-y-2 overflow-y-auto pt-3"
        >
          {rows.map((row, index) => (
            <li
              key={JSON.stringify([row.label, index])}
              className="flex min-w-0 items-center gap-1.25 rounded-lg bg-transparent p-0 text-xs leading-6"
            >
              <span
                aria-hidden="true"
                className="size-1.75 shrink-0 rounded-full"
                style={{
                  backgroundColor: colors[index % colors.length],
                }}
              />

              <span className="min-w-0 flex-1 wrap-break-word text-slate-600" dir="auto">
                {labels[index]}
              </span>

              <span className="shrink-0 font-medium text-slate-900 tabular-nums" dir="auto">
                {formatExactValue(row.value, locale)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {showValues && !dashboard && (
        <details className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm">
          <summary className="cursor-pointer font-medium text-slate-600">
            {t('charts.viewValues')}
          </summary>

          <div className="mt-3 max-h-80 overflow-auto">
            <table className="w-full text-start text-sm">
              <caption className="sr-only">{title}</caption>

              <thead>
                <tr>
                  <th scope="col" className="p-3 text-start">
                    {t('charts.category')}
                  </th>

                  <th scope="col" className="p-3 text-start">
                    {title}
                  </th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row, index) => (
                  <tr
                    key={JSON.stringify([row.label, index])}
                    className="border-t border-slate-200"
                  >
                    <th scope="row" className="p-3 text-start font-normal" dir="auto">
                      {labels[index]}
                    </th>

                    <td className="p-3 text-end tabular-nums" dir="auto">
                      {row.value == null
                        ? t('dataBrowser.null')
                        : formatExactValue(row.value, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
