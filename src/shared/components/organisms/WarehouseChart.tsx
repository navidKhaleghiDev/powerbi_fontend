import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
  type ChartOptions,
  type Plugin,
} from 'chart.js';
import { useEffect, useState } from 'react';
import { Bar, Doughnut, Line, Radar } from 'react-chartjs-2';
import { useLocale, useTranslations } from 'use-intl';

import { formatExactValue } from '@/shared/lib/format-exact-value';

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  RadialLinearScale,
  Tooltip,
);

const dashboardDonutLabels: Plugin<'doughnut'> = {
  id: 'dashboardDonutLabels',
  afterDatasetsDraw(chart) {
    if (!chart.canvas.parentElement?.classList.contains('is-donut-chart')) return;
    const arcs = chart.getDatasetMeta(0).data;
    const ctx = chart.ctx;
    const { left, right } = chart.chartArea;
    const labels = chart.data.labels ?? [];
    const values = chart.data.datasets[0]?.data ?? [];
    ctx.save();
    ctx.font = `12px ${getComputedStyle(chart.canvas).fontFamily || 'sans-serif'}`;
    const styles = getComputedStyle(document.body);
    ctx.fillStyle = styles.getPropertyValue('--chart-foreground').trim() || 'currentColor';
    ctx.strokeStyle = styles.getPropertyValue('--chart-border').trim() || 'currentColor';
    ctx.lineWidth = 1;
    arcs.forEach((arc, index) => {
      const slice = arc as ArcElement;
      const angle = (slice.startAngle + slice.endAngle) / 2;
      const rightSide = Math.cos(angle) >= 0;
      const x1 = slice.x + Math.cos(angle) * (slice.outerRadius + 1);
      const y1 = slice.y + Math.sin(angle) * (slice.outerRadius + 1);
      const x2 = slice.x + Math.cos(angle) * (slice.outerRadius + 18);
      const y2 = slice.y + Math.sin(angle) * (slice.outerRadius + 10);
      const x3 = rightSide ? Math.min(right - 3, x2 + 24) : Math.max(left + 3, x2 - 24);
      const label = labels[index];
      const labelText = Array.isArray(label)
        ? label.join(' ')
        : typeof label === 'string' || typeof label === 'number'
          ? String(label)
          : '';
      const text = `${labelText} (${String(values[index] ?? 0)})`;
      const textWidth = ctx.measureText(text).width;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.lineTo(x3, y2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x1, y1, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.textAlign = rightSide ? 'left' : 'right';
      ctx.textBaseline = 'middle';
      const textX = rightSide
        ? Math.min(x3 + 3, chart.width - textWidth - 4)
        : Math.max(x3 - 3, textWidth + 4);
      ctx.fillText(text, textX, y2);
    });
    ctx.restore();
  },
};

const chartTokens = () => {
  const styles = getComputedStyle(document.body);
  const read = (name: string, fallback: string) => styles.getPropertyValue(name).trim() || fallback;
  return {
    series: [1, 2, 3, 4, 5, 6].map((n) => read(`--chart-${n}`, 'currentColor')),
    text: read('--chart-muted', 'currentColor'),
    foreground: read('--chart-foreground', 'currentColor'),
    grid: read('--chart-grid', 'currentColor'),
    border: read('--chart-border', 'currentColor'),
    surface: read('--chart-surface', 'Canvas'),
    tooltip: read('--chart-tooltip', 'Canvas'),
  };
};
type VisualKind = 'bar' | 'line' | 'doughnut';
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

export const WarehouseChart = ({
  kind,
  title,
  rows,
  showValues = true,
  dashboard = false,
  chartColor,
  categoryColors,
  onSelectValue,
}: Props) => {
  const locale = useLocale();
  const t = useTranslations('studio');
  const [fontFamily, setFontFamily] = useState('sans-serif');
  useEffect(() => {
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) setFontFamily(getComputedStyle(document.body).fontFamily);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  const tokens = chartTokens();
  const primary = chartColor ?? tokens.series[0];
  const colors = categoryColors ?? tokens.series;
  const rtl = locale === 'fa';
  const labels = rows.map((row) => String(row.label ?? t('allRows')));
  const values = rows.map((row) => {
    if (row.value === null || row.value === undefined || row.value === '') return null;
    const value = Number(row.value);
    return Number.isFinite(value) ? value : null;
  });
  const number = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const font = { family: fontFamily, size: dashboard ? 10 : 12 };
  const common = {
    responsive: true,
    onClick: (_event: unknown, elements: { index: number }[]) => {
      const index = elements[0]?.index;
      if (index !== undefined) onSelectValue?.(labels[index]);
    },
    maintainAspectRatio: false,
    animation: false as const,
    locale,
    layout: { padding: { top: 12, bottom: 8 } },
    plugins: {
      legend: {
        display: false,
        position: 'bottom' as const,
        rtl,
        textDirection: rtl ? 'rtl' : 'ltr',
        labels: { color: tokens.text, padding: 16, usePointStyle: true, boxWidth: 10, font },
      },
      tooltip: {
        rtl,
        textDirection: rtl ? 'rtl' : 'ltr',
        backgroundColor: tokens.tooltip,
        titleColor: tokens.foreground,
        bodyColor: tokens.foreground,
        borderColor: tokens.border,
        borderWidth: 1,
        titleFont: font,
        bodyFont: font,
        padding: 12,
        cornerRadius: 6,
        displayColors: true,
        usePointStyle: true,
        callbacks: {
          label: (context: { dataIndex: number }) =>
            `${title}: ${formatExactValue(rows[context.dataIndex]?.value, locale)}`,
        },
      },
    },
  } satisfies ChartOptions<VisualKind>;
  const cartesian = {
    ...common,
    interaction: { mode: 'index' as const, intersect: false },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: tokens.text,
          font,
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 10,
          callback: (_value: string | number, index: number) => {
            const label = labels[index] || '';
            return label.length > 22 ? `${label.slice(0, 21)}…` : label;
          },
        },
      },
      y: {
        beginAtZero: true,
        position: rtl ? ('right' as const) : ('left' as const),
        grid: { color: tokens.grid },
        border: { display: false },
        ticks: {
          color: tokens.text,
          font,
          maxTicksLimit: 7,
          padding: 10,
          callback: (value: string | number) => number.format(Number(value)),
        },
      },
    },
  } satisfies ChartOptions<'bar' | 'line'>;
  const canShowDistribution =
    values.every((value) => value !== null && value >= 0) &&
    values.some((value) => value !== null && value > 0);
  const canvasProps = { role: 'img', 'aria-label': title };
  const finiteValues = values.filter((value): value is number => value !== null);
  const minimum = Math.min(...finiteValues);
  const range = Math.max(...finiteValues) - minimum || 1;

  return (
    <div className="space-y-4">
      <div
        className={`workspace-chart-canvas relative h-[clamp(16rem,35dvh,25rem)] w-full min-w-0${kind === 'pie' && dashboard ? 'is-donut-chart' : ''}`}
        dir={rtl ? 'rtl' : 'ltr'}
      >
        {kind === 'heatmap' ? (
          <div className="bi-heatmap" role="list" aria-label={title}>
            {rows.map((row, index) => {
              const value = values[index];
              const intensity = value == null ? 0 : (value - minimum) / range;
              return (
                <div
                  className="bi-heatmap-cell"
                  role="listitem"
                  key={JSON.stringify([row.label, index])}
                  style={{
                    backgroundColor:
                      value == null
                        ? tokens.surface
                        : `color-mix(in srgb, ${primary} ${Math.round((0.12 + intensity * 0.55) * 100)}%, ${tokens.surface})`,
                  }}
                  title={`${labels[index]}: ${formatExactValue(row.value, locale)}`}
                >
                  <span>{labels[index]}</span>
                  <strong>{formatExactValue(row.value, locale)}</strong>
                </div>
              );
            })}
          </div>
        ) : kind === 'radar' ? (
          <Radar
            {...canvasProps}
            options={{
              ...common,
              scales: {
                r: {
                  beginAtZero: true,
                  ticks: { display: false },
                  grid: { color: tokens.grid },
                  angleLines: { color: tokens.grid },
                  pointLabels: { color: tokens.text, font },
                },
              },
            }}
            data={{
              labels,
              datasets: [
                {
                  label: title,
                  data: values,
                  borderColor: primary,
                  backgroundColor: `color-mix(in srgb, ${primary} 22%, transparent)`,
                  pointBackgroundColor: primary,
                  borderWidth: 2,
                  pointRadius: 3,
                },
              ],
            }}
          />
        ) : kind === 'bar' || kind === 'horizontalBar' ? (
          <Bar
            {...canvasProps}
            options={
              kind === 'horizontalBar'
                ? {
                    ...cartesian,
                    indexAxis: 'y',
                    scales: {
                      x: { ...cartesian.scales.y, position: 'bottom' },
                      y: { ...cartesian.scales.x, position: rtl ? 'right' : 'left' },
                    },
                  }
                : cartesian
            }
            data={{
              labels,
              datasets: [
                {
                  label: title,
                  data: values,
                  backgroundColor: `color-mix(in srgb, ${primary} 82%, transparent)`,
                  hoverBackgroundColor: primary,
                  borderRadius: {
                    topLeft: kind === 'horizontalBar' ? 0 : 4,
                    topRight: 4,
                    bottomLeft: 0,
                    bottomRight: kind === 'horizontalBar' ? 4 : 0,
                  },
                  maxBarThickness: 32,
                },
              ],
            }}
          />
        ) : kind === 'line' ? (
          <Line
            {...canvasProps}
            options={cartesian}
            data={{
              labels,
              datasets: [
                {
                  label: title,
                  data: values,
                  borderColor: primary,
                  backgroundColor: (context) => {
                    const { ctx, chartArea } = context.chart;
                    if (!dashboard || !chartArea) {
                      return `color-mix(in srgb, ${primary} 16%, transparent)`;
                    }
                    const gradient = ctx.createLinearGradient(
                      0,
                      chartArea.top,
                      0,
                      chartArea.bottom,
                    );
                    gradient.addColorStop(0, `color-mix(in srgb, ${primary} 22%, transparent)`);
                    gradient.addColorStop(1, `color-mix(in srgb, ${primary} 0%, transparent)`);
                    return gradient;
                  },
                  fill: true,
                  tension: 0,
                  borderWidth: 2,
                  pointRadius: values.map((_, index) => (index === values.length - 1 ? 3 : 0)),
                  pointBackgroundColor: tokens.surface,
                  pointBorderWidth: 2,
                  pointHoverRadius: 6,
                  pointHitRadius: 12,
                  spanGaps: false,
                },
              ],
            }}
          />
        ) : canShowDistribution ? (
          <Doughnut
            {...canvasProps}
            plugins={[dashboardDonutLabels]}
            options={{
              ...common,
              cutout: '68%',
              layout: {
                padding:
                  kind === 'pie' && dashboard ? { top: 24, right: 52, bottom: 24, left: 52 } : 12,
              },
            }}
            data={{
              labels,
              datasets: [
                {
                  label: title,
                  data: values.map((value) => value ?? 0),
                  backgroundColor: labels.map((_, index) => colors[index % colors.length]),
                  borderColor: 'transparent',
                  borderWidth: 0,
                  borderRadius: 7,
                  spacing: 4,
                  hoverOffset: 5,
                },
              ],
            }}
          />
        ) : (
          <p
            role="status"
            className="flex h-full items-center justify-center rounded-xl bg-slate-50 p-6 text-center text-sm leading-7 text-slate-600"
          >
            {t('charts.noDistribution')}
          </p>
        )}
        {kind === 'pie' && canShowDistribution && !dashboard && (
          <div className="donut-center" aria-live="polite">
            <strong>
              {number.format(values.reduce<number>((sum, value) => sum + (value ?? 0), 0))}
            </strong>
            <span>{t('allRows')}</span>
          </div>
        )}
      </div>
      {kind === 'pie' && canShowDistribution && !dashboard && (
        <ul aria-label={t('charts.categories')} className="donut-reference-legend">
          {rows.map((row, index) => (
            <li
              key={JSON.stringify([row.label])}
              className="flex min-w-0 items-start gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-6"
            >
              <span
                aria-hidden="true"
                className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: colors[index % colors.length] }}
              />
              <span className="min-w-0 flex-1 break-words text-slate-600" dir="auto">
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
                  <tr key={JSON.stringify([row.label])} className="border-t border-slate-200">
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
};
