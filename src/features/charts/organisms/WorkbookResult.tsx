import { Chart } from '@highcharts/react';
import { useQuery } from '@tanstack/react-query';
import { ChartNoAxesCombined, Code2, Table2 } from 'lucide-react';
import { useCallback, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import persianEn from 'react-date-object/locales/persian_en';
import { useLocale, useTranslations } from 'use-intl';

import { ChartSortControl } from '@/features/charts/components/ChartSortControl';
import { accessibleCategoryColors, resolveChartType } from '@/features/charts/lib/chart-design';
import { pivotStackedBar } from '@/features/charts/lib/stacked-bar';
import {
  getSemanticModelTables,
  querySemanticModel,
  semanticCatalogTable,
  semanticFieldName,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  isDateColumn,
  isMeasureColumn,
  isNumericColumn,
  type Sheet,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import {
  getMartColumns,
  queryKpi,
  type KpiQuery,
  type KpiResult,
  type KpiOrderDirection,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_SEMANTIC_MODEL_TABLES,
  KEY_WORKBOOK_MART_COLUMNS,
} from '@/features/kpis/api/query-keys';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { formatExactValue } from '@/shared/lib/format-exact-value';
import { Button } from '@/shared/ui/atoms/button/button';
import '@/shared/lib/highcharts';

import type Highcharts from 'highcharts';

function formatGroupedDate(
  value: unknown,
  granularity: string | undefined,
  locale: string,
): string {
  const raw = String(value);
  if (!granularity || granularity === 'exact' || granularity === 'day') return raw;
  const normalized = raw.replace(/[۰-۹٠-٩]/g, (digit) =>
    String(
      '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) >= 0 ? '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) : '٠١٢٣٤٥٦٧٨٩'.indexOf(digit),
    ),
  );
  const match = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T].*)?$/.exec(normalized);
  if (!match) return raw;
  const isSolar = Number(match[1]) < 1700;
  const parsedDate = isSolar
    ? new DateObject({
        date: `${match[1]}/${match[2]}/${match[3]}`,
        format: 'YYYY/MM/DD',
        calendar: persian,
        locale: persianEn,
      }).toDate()
    : new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
  const date = isSolar
    ? new Date(Date.UTC(parsedDate.getFullYear(), parsedDate.getMonth(), parsedDate.getDate(), 12))
    : parsedDate;
  if (Number.isNaN(date.getTime())) return raw;
  const language = locale === 'fa' ? 'fa-IR' : 'en-US';
  const options = { calendar: 'persian', timeZone: 'UTC' } as const;
  const parts = new Intl.DateTimeFormat('en-US-u-ca-persian', {
    ...options,
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value;
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const localYear = year
    ? new Intl.NumberFormat(language, { useGrouping: false }).format(Number(year))
    : '';
  if (granularity === 'year') return localYear || raw;
  if (granularity === 'month')
    return `${new Intl.DateTimeFormat(language, { ...options, month: 'long' }).format(date)} ${localYear}`;
  if (granularity === 'quarter' && month >= 1 && month <= 12) {
    const seasons =
      locale === 'fa'
        ? ['بهار', 'تابستان', 'پاییز', 'زمستان']
        : ['Spring', 'Summer', 'Autumn', 'Winter'];
    return `${seasons[Math.floor((month - 1) / 3)]} ${localYear}`;
  }
  if (granularity === 'week')
    return new Intl.DateTimeFormat(language, {
      ...options,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  return raw;
}

const buildBarReferenceLines = (
  sheet: Sheet,
  selectedValue?: number,
): Highcharts.YAxisPlotLinesOptions[] => {
  const minLine = sheet.barMinLine.trim() ? Number(sheet.barMinLine) : undefined;
  const maxLine = sheet.barMaxLine.trim() ? Number(sheet.barMaxLine) : undefined;
  return [
    ...(selectedValue !== undefined
      ? [
          {
            value: selectedValue,
            color: withOpacity(sheet.color, 0.95),
            width: 2,
            zIndex: 10,
          },
        ]
      : []),
    ...(minLine !== undefined && Number.isFinite(minLine)
      ? [
          {
            value: minLine,
            color: '#0d9488',
            width: 2,
            dashStyle: 'ShortDash' as const,
            zIndex: 12,
          },
        ]
      : []),
    ...(maxLine !== undefined && Number.isFinite(maxLine)
      ? [
          {
            value: maxLine,
            color: '#db6b45',
            width: 2,
            dashStyle: 'ShortDash' as const,
            zIndex: 12,
          },
        ]
      : []),
  ];
};

const formatSql = (query: string) =>
  query.replace(
    /\s+(FROM|WHERE|GROUP\s+BY|ORDER\s+BY|HAVING|LIMIT|LEFT\s+JOIN|RIGHT\s+JOIN|INNER\s+JOIN|FULL\s+JOIN|JOIN|ON)\b/gi,
    '\n$1',
  );

const renderSql = (query: string) => {
  const tokens = query.split(
    /(\b(?:SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|AS|ON|JOIN|LEFT|RIGHT|INNER|OUTER|FULL|CROSS|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|UNION|ALL|CASE|WHEN|THEN|ELSE|END|IS|NULL|IN|LIKE|ASC|DESC|FINAL)\b|`[^`]*`|'(?:''|[^'])*'|\b\d+(?:\.\d+)?\b|--[^\n]*|\/\*[\s\S]*?\*\/)/gi,
  );
  let tokenOffset = 0;
  return tokens.map((token) => {
    const key = tokenOffset;
    tokenOffset += token.length;
    let className = '';
    if (
      /^(SELECT|DISTINCT|FROM|WHERE|AND|OR|NOT|AS|ON|JOIN|LEFT|RIGHT|INNER|OUTER|FULL|CROSS|GROUP|BY|ORDER|HAVING|LIMIT|OFFSET|UNION|ALL|CASE|WHEN|THEN|ELSE|END|IS|NULL|IN|LIKE|ASC|DESC|FINAL)$/i.test(
        token,
      )
    ) {
      className = 'text-[#7c3aed] font-bold';
    } else if (token.startsWith('`')) className = 'text-[#0369a1]';
    else if (token.startsWith("'")) className = 'text-[#15803d]';
    else if (/^\d/.test(token)) className = 'text-[#c2410c]';
    else if (token.startsWith('--') || token.startsWith('/*')) className = 'text-[#64748b] italic';
    return className ? (
      <span key={key} className={className}>
        {token}
      </span>
    ) : (
      token
    );
  });
};

function SqlEditorPanel({ query, label }: { query: string; label: string }) {
  const lines = formatSql(query).split('\n');
  const keyedLines = lines.map((line, index) => ({
    line,
    key: lines.slice(0, index).join('\n').length + index,
  }));
  return (
    <div
      className="grid min-h-0 w-full min-w-0 grid-cols-[auto_minmax(0,1fr)] overflow-auto rounded-xl border border-[#d5e0ef] bg-[linear-gradient(145deg,#f8fafc,#eef3fa)] font-mono text-[0.82rem] leading-[1.65] text-[#23395f]"
      role="region"
      aria-label={label}
      dir="ltr"
      tabIndex={0}
    >
      <div
        className="grid min-w-12 content-start border-e border-[#dce4f1] bg-[#e2e8f0]/36 px-[0.65rem] py-4 text-end text-[#8794a8] select-none"
        aria-hidden="true"
      >
        {keyedLines.map(({ key }, index) => (
          <span key={key}>{index + 1}</span>
        ))}
      </div>
      <pre className="m-0 min-w-max px-[1.2rem] py-4 font-mono text-[0.82rem] leading-[1.65] whitespace-pre text-[#243552]">
        <code>
          {keyedLines.map(({ line, key }) => (
            <span className="block min-h-[1.65em]" key={key}>
              {renderSql(line)}
              {'\n'}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const withOpacity = (hex: string, opacity: number) => {
  const normalized = /^#[\da-f]{6}$/i.test(hex) ? hex.slice(1) : '3656c6';
  const [red, green, blue] = [0, 2, 4].map((offset) =>
    Number.parseInt(normalized.slice(offset, offset + 2), 16),
  );
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`;
};

const adjustColor = (hex: string, amount: number) => {
  if (!/^#[\da-f]{6}$/i.test(hex)) return hex;
  const channels = [0, 2, 4].map((offset) =>
    Number.parseInt(hex.slice(offset + 1, offset + 3), 16),
  );
  return `#${channels
    .map((channel) => Math.round(channel + (amount >= 0 ? 255 - channel : channel) * amount))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`;
};

const glassColor = (hex: string): Highcharts.GradientColorObject => ({
  linearGradient: { x1: 0.18, y1: 0, x2: 0.82, y2: 1 },
  stops: [
    [0, adjustColor(hex, 0.2)],
    [0.52, hex],
    [1, adjustColor(hex, -0.08)],
  ],
});

interface WorkbookResultProps {
  sheet: Sheet;
  refreshSeconds?: number;
  header?: ReactNode;
  onEdit?: (patch: Partial<Sheet>) => void;
  dashboard?: boolean;
  queryResult?: KpiResult;
  onSelectValue?: (value: string) => void;
  orderDirection?: KpiOrderDirection;
  onOrderDirectionChange?: (value: KpiOrderDirection) => void;
}

export function WorkbookResult({
  sheet,
  refreshSeconds = 0,
  header,
  onEdit,
  dashboard = false,
  queryResult,
  onSelectValue,
  orderDirection,
  onOrderDirectionChange,
}: WorkbookResultProps) {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: Boolean(sheet.table) });
  const semanticId = sheet.table.startsWith('semantic:') ? Number(sheet.table.slice(9)) : null;
  const semanticTables = useQuery({
    queryKey: [...KEY_SEMANTIC_MODEL_TABLES, semanticId],
    queryFn: ({ signal }) => getSemanticModelTables(semanticId ?? 0, signal),
    enabled: signedIn && semanticId !== null,
    retry: false,
  });
  const [activeTab, setActiveTab] = useState<'plot' | 'data' | 'query'>('plot');
  const [previewOrder, setPreviewOrder] = useState<KpiOrderDirection>('asc');
  const chartObserverRef = useRef<ResizeObserver | null>(null);
  const [chartSize, setChartSize] = useState<{
    element: HTMLDivElement;
    width: number;
    height: number;
  } | null>(null);
  const attachChartCanvas = useCallback((canvas: HTMLDivElement | null) => {
    chartObserverRef.current?.disconnect();
    chartObserverRef.current = null;
    if (!canvas) {
      setChartSize(null);
      return;
    }
    const measure = () => {
      const { width, height } = canvas.getBoundingClientRect();
      const nextWidth = Math.round(width);
      const nextHeight = Math.round(height);
      if (nextWidth > 0 && nextHeight > 0) {
        setChartSize((current) =>
          current?.element === canvas &&
          current.width === nextWidth &&
          current.height === nextHeight
            ? current
            : { element: canvas, width: nextWidth, height: nextHeight },
        );
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    chartObserverRef.current = observer;
  }, []);
  const legendId = useId();
  const martTable = useQuery({
    queryKey: [...KEY_WORKBOOK_MART_COLUMNS, sheet.table],
    queryFn: ({ signal }) => getMartColumns(sheet.table, signal),
    enabled:
      signedIn &&
      Boolean(sheet.table) &&
      semanticId === null &&
      Boolean(catalog.data) &&
      !catalog.data?.some(({ name }) => name === sheet.table),
    retry: false,
  });
  const table = signedIn
    ? semanticId !== null && semanticTables.data
      ? semanticCatalogTable(semanticId, semanticTables.data)
      : (catalog.data?.find(({ name }) => name === sheet.table) ?? martTable.data)
    : undefined;
  const normalizeField = (name: string) =>
    semanticId !== null && name ? semanticFieldName(name, 0) : name;
  const dimension = table?.columns.find(({ name }) => name === normalizeField(sheet.dimension));
  const measure = table?.columns.find(
    ({ name, type }) => name === normalizeField(sheet.measure) && isMeasureColumn(type),
  );
  const missingFilterColumn = sheet.filters.some(
    (filter) => !table?.columns.some(({ name }) => name === normalizeField(filter.column)),
  );
  const dateDimension = Boolean(dimension && isDateColumn(dimension.type));
  const chart = resolveChartType(sheet.chart, sheet.dimension, dimension?.type);
  const textOnly = chart === 'text';
  const selectedDimensions = useMemo(
    () =>
      !textOnly && sheet.dimension
        ? [
            { column: sheet.dimension, granularity: sheet.dimensionGranularity },
            ...sheet.additionalDimensions,
          ]
        : [],
    [textOnly, sheet.dimension, sheet.dimensionGranularity, sheet.additionalDimensions],
  );
  const resolvedDimensions = selectedDimensions.map((item) => ({
    ...item,
    field: table?.columns.find(({ name }) => name === normalizeField(item.column)),
  }));
  const request: KpiQuery | null =
    table &&
    (dimension || measure || textOnly) &&
    (textOnly || resolvedDimensions.every(({ field }) => field)) &&
    (!sheet.measure || measure) &&
    (!sheet.measureOperator ||
      (sheet.aggregation === 'sum' &&
        sheet.otherField &&
        table.columns.some(
          ({ name, type }) => name === normalizeField(sheet.otherField) && isNumericColumn(type),
        ))) &&
    !missingFilterColumn
      ? {
          table_name: table.name,
          dimensions: textOnly
            ? []
            : resolvedDimensions.flatMap(({ field, granularity }) =>
                field
                  ? [
                      {
                        column: field.name,
                        granularity: isDateColumn(field.type) ? granularity : ('exact' as const),
                      },
                    ]
                  : [],
              ),
          ...(measure ? { measure: measure.name } : {}),
          ...(measure && sheet.aggregation === 'sum' && sheet.measureOperator && sheet.otherField
            ? { operator: sheet.measureOperator, other_field: normalizeField(sheet.otherField) }
            : {}),
          aggregation: measure ? sheet.aggregation : 'count',
          limit: sheet.limit,
          order_direction: previewOrder,
          filters: sheet.filters,
        }
      : null;
  const result = useQuery({
    queryKey: ['workbook-result', request],
    queryFn: ({ signal }) => {
      if (!request) throw new Error('Missing worksheet query');
      return semanticId !== null
        ? querySemanticModel(semanticId, request, signal)
        : queryKpi(request, signal);
    },
    enabled: request !== null && queryResult === undefined,
    refetchInterval: refreshSeconds > 0 ? refreshSeconds * 1000 : false,
    retry: false,
    meta: { errorPresentation: 'inline' },
  });
  const resolvedResult = queryResult ?? result.data;
  const rows = useMemo(
    () =>
      resolvedResult
        ? resolvedResult.y.flatMap((raw, index) => {
            if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return [];
            const number = Number(raw);
            const label = !textOnly && sheet.dimension ? resolvedResult.x[index] : t('all');
            const values = (Array.isArray(label) ? label : [label]).map((value, valueIndex) =>
              typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
                ? formatGroupedDate(value, selectedDimensions[valueIndex]?.granularity, locale)
                : t('blankValue'),
            );
            return Number.isFinite(number)
              ? [
                  {
                    id: `${index}:${JSON.stringify(values)}`,
                    label: values.join(' / '),
                    values,
                    value: number,
                  },
                ]
              : [];
          })
        : [],
    [resolvedResult, sheet.dimension, selectedDimensions, textOnly, t, locale],
  );
  const { maxValue, maxIndex, minValue, minIndex } = useMemo(
    () =>
      rows.reduce(
        (best, row, index) => ({
          maxValue: row.value > best.maxValue ? row.value : best.maxValue,
          maxIndex: row.value > best.maxValue ? index : best.maxIndex,
          minValue: row.value < best.minValue ? row.value : best.minValue,
          minIndex: row.value < best.minValue ? index : best.minIndex,
        }),
        {
          maxValue: Number.NEGATIVE_INFINITY,
          maxIndex: 0,
          minValue: Number.POSITIVE_INFINITY,
          minIndex: 0,
        },
      ),
    [rows],
  );
  const barAxisMax = maxValue > 0 ? maxValue / 0.75 : 1;
  const barTrackData = useMemo(
    () =>
      rows.map(({ label }) => ({
        name: label,
        y: barAxisMax,
        color: {
          pattern: {
            anchorToPoint: true,
            backgroundColor: withOpacity(sheet.color, 0.06),
            color: withOpacity(sheet.color, 0.18),
            path: { d: 'M 0 8 L 8 0', strokeWidth: 1 },
            width: 8,
            height: 8,
          },
        },
      })),
    [barAxisMax, rows, sheet.color],
  );
  const barValueData = useMemo(
    () =>
      rows.map(({ label, value }) => ({
        name: label,
        y: value,
        color: withOpacity(sheet.color, 0.72),
      })),
    [rows, sheet.color],
  );
  const hint = queryResult
    ? 'noRows'
    : !signedIn
      ? 'catalogSignIn'
      : !sheet.table
        ? 'chooseLiveFields'
        : catalog.isPending && !queryResult
          ? 'catalogLoading'
          : !table
            ? 'catalogUnavailable'
            : missingFilterColumn
              ? 'filterColumnUnavailable'
              : !request
                ? 'chooseLiveFields'
                : result.isPending && !queryResult
                  ? 'liveQueryLoading'
                  : result.isError && !queryResult
                    ? 'liveQueryError'
                    : 'noRows';
  const isLoading =
    Boolean(sheet.table) &&
    ((catalog.isPending && !queryResult) ||
      (semanticId !== null && semanticTables.isPending && !queryResult) ||
      (request !== null && result.isPending && !queryResult));
  if (isLoading) {
    return (
      <div
        className="nb-chart-loading flex flex-col justify-center gap-6 rounded-lg bg-[#f8faff] p-7.5 [.nb-workbook-sheet_.nb-workbook-plot>&]:min-h-65 [.nb-workbook-sheet_.nb-workbook-plot>&]:flex-1"
        role="status"
        aria-label={t('liveQueryLoading')}
      >
        <span className="block h-3.5 w-[30%] animate-[nb-preview-pulse_1.4s_ease-in-out_infinite] rounded-[5px] bg-[linear-gradient(90deg,#e6edf7_25%,#f5f8fc_50%,#e6edf7_75%)] bg-size-[200%_100%] motion-reduce:animate-none" />
        <div
          className="flex h-[min(35vh,240px)] items-end gap-[8%] border-b border-[#dfe7f2] [&>i]:block [&>i]:h-[45%] [&>i]:flex-1 [&>i]:animate-[nb-preview-pulse_1.4s_ease-in-out_infinite] [&>i]:rounded-[5px] [&>i]:bg-[linear-gradient(90deg,#e6edf7_25%,#f5f8fc_50%,#e6edf7_75%)] [&>i]:bg-size-[200%_100%] motion-reduce:[&>i]:animate-none [&>i:nth-child(2n)]:h-[70%] [&>i:nth-child(3n)]:h-[90%]"
          aria-hidden="true"
        >
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    );
  }
  if (!rows.length) {
    return (
      <div
        className="nb-workbook-empty grid min-h-44 place-content-center justify-items-center gap-[0.55rem] p-4 text-center text-(--nb-muted) [&_svg]:text-[#6377af] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-center [.nb-workbook-sheet_&]:gap-3 [.nb-workbook-sheet_&]:rounded-[14px] [.nb-workbook-sheet_&]:bg-[#f8faff] [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:h-auto [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:w-[min(260px,55%)] [.nb-workbook-sheet_.nb-workbook-plot>&]:min-h-65 [.nb-workbook-sheet_.nb-workbook-plot>&]:flex-1"
        role="status"
      >
        {(queryResult === undefined || onOrderDirectionChange) && (
          <ChartSortControl
            chartType={chart}
            value={queryResult === undefined ? previewOrder : (orderDirection ?? 'asc')}
            onChange={
              queryResult === undefined
                ? setPreviewOrder
                : (onOrderDirectionChange ?? setPreviewOrder)
            }
          />
        )}
        <EmptyStateIllustration />
        <span>{t(hint)}</span>
        {request && result.isError && !queryResult && (
          <div role="alert">
            <p>{result.error.message}</p>
            <Button variant="ghost" size="auto" type="button" onClick={() => void result.refetch()}>
              {t('catalogRetry')}
            </Button>
          </div>
        )}
      </div>
    );
  }
  const valueLabel = measure
    ? sheet.measureOperator && sheet.otherField
      ? sheet.measureOperator === '-' || sheet.measureOperator === '/'
        ? `SUM(${measure.name}) ${sheet.measureOperator} SUM(${sheet.otherField})`
        : `SUM(${measure.name} ${sheet.measureOperator} ${sheet.otherField})`
      : t('measureAggregation', {
          aggregation: t(`aggregations.${sheet.aggregation}`),
          column: measure.name,
        })
    : t('countRows');
  const selectRawValue = (label: string) => {
    if (rows.filter((row) => row.label === label).length !== 1) return;
    const index = rows.findIndex((row) => row.label === label);
    const raw = index >= 0 ? resolvedResult?.x[Number(rows[index].id.split(':')[0])] : undefined;
    if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean')
      onSelectValue?.(String(raw));
  };
  const format = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const percentageFormat = new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const pieTotal = rows.reduce((total, row) => total + Math.max(0, row.value), 0);
  const isCircularChart = chart === 'pie' || chart === 'donut';
  const isRadialCircularChart = isCircularChart && sheet.circularChartVariant !== 'standard';
  const isSemicircleChart = sheet.circularChartVariant === 'semicircle';
  const radialRingThickness = 0.4;
  const chartLabel = sheet.widgetTitle.trim() || sheet.name || t('value');
  const displayedValue = format.format(rows[0].value);
  const rowKeyOccurrences = new Map<string, number>();
  const dataTable = (
    <div
      className="nb-workbook-table w-full overflow-auto [&_:is(th,td)]:border-b [&_:is(th,td)]:border-(--nb-border) [&_:is(th,td)]:p-[0.55rem] [&_:is(th,td)]:text-start [&_table]:w-full [&_table]:border-collapse [&_table]:text-[0.87rem] [&_th]:sticky [&_th]:top-0 [&_th]:bg-[#eef3fc] [&_tr:nth-child(even)_td]:bg-[#f7f9fc] [.nb-workbook-result--dashboard_&]:max-h-full [.nb-workbook-result--dashboard_&]:min-h-0 [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-sheet_&]:rounded-xl [.nb-workbook-sheet_&]:[&_:is(th,td)]:border-[#e6edf5] [.nb-workbook-sheet_&]:[&_th]:bg-[#f1f5fb]"
      role="region"
      aria-label={t('viewData')}
      tabIndex={0}
    >
      <table aria-label={sheet.name || t('value')}>
        <thead>
          <tr>
            {selectedDimensions.length > 1 ? (
              selectedDimensions.map(({ column }) => (
                <th scope="col" key={column}>
                  {column}
                </th>
              ))
            ) : (
              <th scope="col">{dimension?.name ?? t('group')}</th>
            )}
            <th scope="col" className="text-end! tabular-nums">
              {valueLabel}
            </th>
          </tr>
        </thead>
        <tbody>
          {resolvedResult?.y.map((rowValue, index) => {
            const rawLabel = !textOnly && sheet.dimension ? resolvedResult.x[index] : t('all');
            const values = (Array.isArray(rawLabel) ? rawLabel : [rawLabel]).map(
              (value, valueIndex) =>
                value == null
                  ? t('blankValue')
                  : formatGroupedDate(value, selectedDimensions[valueIndex]?.granularity, locale),
            );
            const number = rowValue == null || rowValue === '' ? null : Number(rowValue);
            const rowIdentity = JSON.stringify([rawLabel, rowValue]);
            const occurrence = rowKeyOccurrences.get(rowIdentity) ?? 0;
            rowKeyOccurrences.set(rowIdentity, occurrence + 1);
            return (
              <tr key={`${rowIdentity}:${occurrence}`}>
                {selectedDimensions.length > 1 ? (
                  selectedDimensions.map((item, valueIndex) => (
                    <td key={item.column}>
                      <bdi>{values[valueIndex] ?? t('blankValue')}</bdi>
                    </td>
                  ))
                ) : (
                  <td>
                    <bdi>{values[0]}</bdi>
                  </td>
                )}
                <td className="text-end! tabular-nums">
                  {number !== null && Number.isFinite(number)
                    ? format.format(number)
                    : t('blankValue')}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  const pieHasInvalidValues =
    (chart === 'pie' || chart === 'donut') &&
    (rows.some(({ value }) => value < 0) || !rows.some(({ value }) => value > 0));
  const { color } = sheet;
  const chartRows = rows;
  const isStackedBar = chart === 'bar' && sheet.barChartVariant !== 'standard';
  const isPercentBar = isStackedBar && sheet.barChartVariant === 'percent';
  const stackedBar = isStackedBar ? pivotStackedBar(rows) : undefined;
  const groupedLine =
    (chart === 'line' || chart === 'area') && selectedDimensions.length > 1
      ? pivotStackedBar(rows)
      : undefined;
  const missingStackDimensions = isStackedBar && selectedDimensions.length < 2;
  const invalidPercentValues = isPercentBar && rows.some(({ value }) => value < 0);
  const showZeroBaseline = ['bar', 'line', 'spline', 'area'].includes(chart) && minValue < 0;
  const categories =
    stackedBar?.categories ?? groupedLine?.categories ?? chartRows.map(({ label }) => label);
  const selectedMaxBar = chartRows[maxIndex];
  const categoryTitle =
    sheet.xAxisTitle.trim() || selectedDimensions.map(({ column }) => column).join(' / ');
  const measureTitle = sheet.yAxisTitle.trim() || valueLabel;
  const styles = getComputedStyle(document.body);
  const negativeColor = styles.getPropertyValue('--action-danger-default').trim() || '#ef4444';
  const muted = '#334155';
  const border = dashboard
    ? '#dce5f1'
    : styles.getPropertyValue('--chart-border').trim() || '#e2e8f0';
  const surface = dashboard ? '#fff' : styles.getPropertyValue('--chart-surface').trim() || '#fff';
  const grid = '#e2e8f0';
  const zeroBaseline: Highcharts.YAxisPlotLinesOptions[] = showZeroBaseline
    ? [{ value: 0, color: muted, width: 1.5, zIndex: 3 }]
    : [];
  const horizontal = sheet.transposed;
  const lineValueDataLabels: Highcharts.DataLabelsOptions = {
    enabled: sheet.showValues,
    allowOverlap: !dashboard,
    crop: dashboard,
    overflow: dashboard ? 'justify' : 'allow',
    padding: 2,
    y: -8,
    style: {
      color: '#17243a',
      fontSize: '11px',
      fontWeight: '600',
      textOutline: '2px #ffffff',
    },
    formatter() {
      return dashboard && this.y != null
        ? new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(
            this.y,
          )
        : formatExactValue(this.y, locale);
    },
  };
  const seriesType = isRadialCircularChart
    ? 'solidgauge'
    : isCircularChart
      ? 'pie'
      : chart === 'heatmap'
        ? 'heatmap'
        : chart === 'area'
          ? 'areaspline'
          : chart === 'radar'
            ? 'area'
            : chart === 'spline'
              ? 'spline'
              : chart === 'bar'
                ? horizontal
                  ? 'bar'
                  : 'column'
                : chart === 'square' || chart === 'circle' || chart === 'shape'
                  ? 'scatter'
                  : 'line';
  const categoryColors = [
    color,
    ...accessibleCategoryColors.filter((item) => item !== color),
  ].slice(0, 7);
  const categoryAxisLength = horizontal ? chartSize?.height : chartSize?.width;
  const categoryLabelStep = Math.max(
    1,
    Math.ceil(
      categories.length /
        Math.max(1, Math.floor((categoryAxisLength ?? 360) / (horizontal ? 32 : 72))),
    ),
  );
  const options: Highcharts.Options = {
    colorAxis: chart === 'heatmap' ? { minColor: '#eef4ff', maxColor: color } : undefined,
    chart: {
      type: seriesType,
      inverted: horizontal && seriesType === 'line',
      backgroundColor: 'transparent',
      width: chartSize?.width,
      height: chartSize?.height,
      reflow: true,
      marginBottom:
        chart === 'bar'
          ? seriesType === 'bar'
            ? 32
            : chartRows.some(({ label }) => label.length > 12)
              ? dashboard
                ? 48
                : 80
              : dashboard
                ? 32
                : 48
          : ['line', 'area'].includes(chart)
            ? dateDimension || chartRows.some(({ label }) => label.length > 16)
              ? dashboard
                ? 48
                : 92
              : dashboard
                ? 32
                : 48
            : undefined,
      polar: chart === 'radar',
      spacing: isRadialCircularChart
        ? [12, 12, 12, 12]
        : chart === 'radar'
          ? [24, 28, 22, 28]
          : ['bar', 'line', 'area'].includes(chart)
            ? dashboard
              ? [4, 4, 2, 4]
              : [12, 12, 4, 12]
            : [28, 28, 32, 28],
      style: { fontFamily: 'inherit' },
    },
    pane: isRadialCircularChart
      ? {
          startAngle: isSemicircleChart ? -90 : 0,
          endAngle: isSemicircleChart ? 90 : 360,
          center: isSemicircleChart ? ['50%', '88%'] : ['50%', '50%'],
          size: isSemicircleChart ? (dashboard ? '100%' : '140%') : '76%',
          background: chartRows.map((_, index) => {
            const ringCount = Math.max(chartRows.length, 1);
            const outerRadius = 100 - (index / ringCount) * 100;
            const innerRadius = 100 - ((index + radialRingThickness) / ringCount) * 100;
            return {
              outerRadius: `${outerRadius}%`,
              innerRadius: `${innerRadius}%`,
              backgroundColor: 'rgba(148, 163, 184, 0.16)',
              borderWidth: 0,
              shape: 'arc' as const,
            };
          }),
        }
      : undefined,
    title: { text: '' },
    credits: { enabled: false },
    accessibility: { enabled: true, description: chartLabel },
    colors: categoryColors,
    responsive: {
      rules: [
        {
          condition: { maxWidth: 480 },
          chartOptions: {
            chart: { spacing: [8, 8, 8, 8] },
            legend: { padding: 4, itemStyle: { fontSize: '10px' } },
            xAxis: {
              title: { text: undefined },
              labels: { style: { fontSize: '10px' } },
            },
            yAxis: { title: { text: undefined } },
            plotOptions: { series: { dataLabels: { enabled: false } } },
          },
        },
        {
          condition: { maxHeight: 260 },
          chartOptions: {
            chart: { marginBottom: 32, spacing: [4, 4, 4, 4] },
            legend: { enabled: false },
            xAxis: { title: { text: undefined } },
            yAxis: { title: { text: undefined } },
            plotOptions: { series: { dataLabels: { enabled: false } } },
          },
        },
      ],
    },
    legend: {
      enabled: ['pie', 'donut'].includes(chart) ? false : sheet.showLegend,
      align: 'right',
      verticalAlign: 'top',
      layout: 'horizontal',
      y: -8,
      symbolRadius: 6,
      itemHoverStyle: { color, opacity: 0.72 },
      itemStyle: { color: muted, fontSize: '12px', fontWeight: '500' },
      itemMarginTop: 6,
      itemMarginBottom: 6,
      padding: 12,
    },
    xAxis: {
      categories,
      visible: sheet.showXAxis && chart !== 'pie' && !isRadialCircularChart,
      gridLineInterpolation: chart === 'radar' ? 'polygon' : 'circle',
      tickmarkPlacement: chart === 'radar' ? 'on' : 'between',
      title: {
        text: chart === 'bar' ? '' : horizontal ? measureTitle : categoryTitle,
        margin: ['bar', 'line', 'area'].includes(chart) ? 12 : 20,
        style: { color: '#1e293b', fontSize: '14px', fontWeight: '600' },
      },
      lineColor: border,
      lineWidth: chart === 'bar' || chart === 'radar' ? 0 : 1,
      tickLength: 0,
      gridLineWidth: ['line', 'area'].includes(chart) && sheet.showGrid ? 1 : 0,
      gridLineColor: grid,
      gridLineDashStyle: sheet.gridStyle,
      crosshair: ['line', 'area'].includes(chart)
        ? {
            color: withOpacity(color, 0.72),
            width: 1,
            dashStyle: 'ShortDash',
            snap: false,
            zIndex: 10,
          }
        : undefined,
      labels: {
        style: {
          color: muted,
          fontSize: ['bar', 'line', 'area'].includes(chart) ? '11px' : '12px',
        },
        distance: ['bar', 'line', 'area'].includes(chart) ? 5 : 12,
        autoRotation:
          dateDimension && ['line', 'area'].includes(chart) && chartRows.length <= 12
            ? []
            : ['bar', 'line', 'area'].includes(chart)
              ? [-35]
              : [-45],
        step: categoryLabelStep,
        formatter() {
          if (!dateDimension) {
            const label = String(this.value);
            return ['bar', 'line', 'area'].includes(chart) && label.length > 13
              ? `${label.slice(0, 12)}…`
              : label;
          }
          return String(this.value).trim();
        },
      },
    },
    yAxis: {
      visible: sheet.showYAxis && chart !== 'pie' && !isRadialCircularChart,
      min: isRadialCircularChart
        ? 0
        : ['bar', 'line', 'area'].includes(chart) && chartRows.every(({ value }) => value >= 0)
          ? 0
          : undefined,
      max:
        isRadialCircularChart || isPercentBar
          ? 100
          : chart === 'bar' && !isStackedBar && maxValue > 0
            ? barAxisMax
            : showZeroBaseline && maxValue <= 0
              ? 0
              : undefined,
      plotLines: zeroBaseline,
      tickInterval: isPercentBar ? 20 : undefined,
      title: {
        text:
          chart === 'bar' || chart === 'radar' || isRadialCircularChart
            ? ''
            : horizontal
              ? categoryTitle
              : measureTitle,
        margin: 24,
        style: { color: '#1e293b', fontSize: '14px', fontWeight: '600' },
      },
      gridLineInterpolation: chart === 'radar' ? 'polygon' : 'circle',
      gridLineWidth: sheet.showGrid ? 1 : 0,
      gridLineColor: grid,
      gridLineDashStyle: sheet.gridStyle,
      crosshair: ['line', 'area'].includes(chart)
        ? {
            color: withOpacity(color, 0.42),
            width: 1,
            dashStyle: 'ShortDash',
            snap: false,
            zIndex: 10,
          }
        : undefined,
      lineColor: border,
      lineWidth: chart === 'line' ? 1 : 0,
      tickLength: 0,
      labels: {
        style: {
          color: chart === 'bar' ? '#64748b' : muted,
          fontSize: '12px',
          fontWeight: chart === 'bar' ? '500' : undefined,
        },
        distance: 12,
        enabled: !isRadialCircularChart,
        formatter() {
          if (isPercentBar) return percentageFormat.format(Number(this.value) / 100);
          return new Intl.NumberFormat(locale, {
            notation: 'compact',
            maximumFractionDigits: 1,
          }).format(Number(this.value));
        },
      },
    },
    tooltip: {
      enabled: sheet.showTooltip,
      shared: ['bar', 'line', 'area'].includes(chart),
      followPointer: chart === 'bar',
      backgroundColor: '#ffffff',
      borderColor: '#dce6f4',
      borderWidth: 1,
      borderRadius: 12,
      style: { backdropFilter: 'blur(14px)', color: '#17243a' },
      shadow: true,
      formatter() {
        const point = this.points?.[0] ?? this;
        const category = point.category ?? point.name ?? point.key;
        if (isStackedBar || groupedLine) {
          const entries = (this.points ?? [point]).map((item) => {
            const percentage =
              isPercentBar && item.percentage != null
                ? ` (${percentageFormat.format(item.percentage / 100)})`
                : '';
            return `${item.series.name}: ${formatExactValue(item.y, locale)}${percentage}`;
          });
          return [String(category), ...entries].join('<br/>');
        }
        if (isRadialCircularChart) {
          return `${category}: ${percentageFormat.format(Number(point.y ?? 0) / 100)}`;
        }
        return `${category}: ${formatExactValue(point.y, locale)}`;
      },
    },
    plotOptions: {
      series: {
        animation: false,
        states: { hover: { brightness: 0.12 }, inactive: { opacity: 0.48 } },
        point: {
          events: {
            click() {
              if (!['pie', 'donut'].includes(chart))
                selectRawValue(String(this.name ?? this.category ?? ''));
            },
          },
        },
        dataLabels: {
          enabled: sheet.showValues && (chart !== 'bar' || isStackedBar),
          formatter() {
            if (isPercentBar) return percentageFormat.format((this.percentage ?? 0) / 100);
            return dashboard && this.y != null
              ? new Intl.NumberFormat(locale, {
                  notation: 'compact',
                  maximumFractionDigits: 1,
                }).format(this.y)
              : formatExactValue(this.y, locale);
          },
        },
      },
      column: {
        stacking: isStackedBar ? (isPercentBar ? 'percent' : 'normal') : undefined,
        color,
        borderWidth: 0,
        borderRadius: { radius: sheet.barRadius, where: 'all' },
        maxPointWidth: dashboard
          ? Math.max(
              12,
              Math.min(58, ((chartSize?.width ?? 300) / Math.max(categories.length, 1)) * 0.6),
            )
          : 58,
        pointPadding: 0.06,
        groupPadding: 0.08,
        states: { inactive: { opacity: 1 } },
      },
      bar: {
        stacking: isStackedBar ? (isPercentBar ? 'percent' : 'normal') : undefined,
        color,
        borderWidth: 0,
        borderRadius: { radius: sheet.barRadius, where: 'all' },
        maxPointWidth: dashboard
          ? Math.max(
              12,
              Math.min(58, ((chartSize?.width ?? 300) / Math.max(categories.length, 1)) * 0.6),
            )
          : 58,
        pointPadding: 0.06,
        groupPadding: 0.08,
        states: { inactive: { opacity: 1 } },
      },
      line: {
        color,
        lineWidth: sheet.lineWidth,
        dashStyle: sheet.lineStyle,
        marker: {
          enabled: sheet.pointRadius > 0,
          radius: sheet.pointRadius,
          symbol: sheet.markerShape,
          lineColor: surface,
          lineWidth: 2,
          states: { hover: { radius: sheet.pointRadius + 2 } },
        },
      },
      area: {
        color,
        lineColor: color,
        lineWidth: sheet.lineWidth,
        dashStyle: sheet.lineStyle,
        fillColor: withOpacity(color, chart === 'radar' ? 0.2 : 0.22),
        marker: {
          enabled: sheet.pointRadius > 0,
          radius: sheet.pointRadius,
          symbol: sheet.markerShape,
          lineColor: surface,
          lineWidth: 2,
        },
        pointPlacement: chart === 'radar' ? 'on' : undefined,
      },
      areaspline: {
        color,
        lineColor: color,
        lineWidth: sheet.lineWidth,
        dashStyle: sheet.lineStyle,
        fillColor: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0, withOpacity(color, 0.34)],
            [1, withOpacity(color, 0.015)],
          ],
        },
        marker: {
          enabled: sheet.pointRadius > 0,
          radius: sheet.pointRadius,
          symbol: sheet.markerShape,
          lineColor: surface,
          lineWidth: 2,
          states: { hover: { radius: Math.max(6, sheet.pointRadius + 3) } },
        },
        threshold: 0,
        states: { hover: { lineWidth: sheet.lineWidth + 0.5 } },
      },
      scatter: {
        marker: {
          enabled: true,
          radius: sheet.pointRadius,
          symbol: chart === 'square' ? 'square' : chart === 'shape' ? 'triangle' : 'circle',
        },
      },
      pie: {
        innerSize: chart === 'donut' ? '62%' : '0%',
        borderColor: 'rgba(255, 255, 255, 0.88)',
        borderWidth: 2,
        borderRadius: 5,
        shadow: {
          color: 'rgba(33, 55, 88, 0.16)',
          offsetX: 0,
          offsetY: 2,
          opacity: 0.16,
          width: 7,
        },
        dataLabels: {
          enabled: sheet.showValues,
          distance: 18,
          formatter() {
            const percentage = new Intl.NumberFormat(locale, {
              style: 'percent',
              maximumFractionDigits: 0,
            }).format((this.percentage ?? 0) / 100);
            return `${this.name}: ${percentage}`;
          },
          style: { color: '#17243a', fontSize: '9px', fontWeight: '600', textOutline: '2px #fff' },
        },
        point: {
          events: {
            click() {
              onEdit?.({ selectedPieSlice: this.name });
              selectRawValue(String(this.name ?? this.category ?? ''));
            },
          },
        },
      },
      solidgauge: {
        rounded: true,
        linecap: 'round',
        dataLabels: { enabled: false },
        stickyTracking: false,
      },
    },
    series: isRadialCircularChart
      ? chartRows.map(({ label, value }, index) => {
          const ringCount = Math.max(chartRows.length, 1);
          const outerRadius = 100 - (index / ringCount) * 100;
          const innerRadius = 100 - ((index + radialRingThickness) / ringCount) * 100;
          const sliceColor =
            sheet.pieSliceColors[label] ?? categoryColors[index % categoryColors.length];
          return {
            type: 'solidgauge' as const,
            name: label,
            data: [
              {
                name: label,
                y: pieTotal > 0 ? (Math.max(0, value) / pieTotal) * 100 : 0,
                color: glassColor(sliceColor),
                radius: `${outerRadius}%`,
                innerRadius: `${innerRadius}%`,
              },
            ],
            showInLegend: false,
          };
        })
      : groupedLine
        ? groupedLine.series.map((item, index) => {
            const seriesColor = categoryColors[index % categoryColors.length];
            return {
              type: chart === 'area' ? ('areaspline' as const) : ('line' as const),
              name: item.name,
              color: seriesColor,
              negativeColor,
              ...(chart === 'area'
                ? {
                    fillColor: withOpacity(seriesColor, 0.22),
                    negativeFillColor: withOpacity(negativeColor, 0.22),
                  }
                : {}),
              data: item.data,
              dataLabels: lineValueDataLabels,
            };
          })
        : chart === 'bar' && isStackedBar
          ? (stackedBar?.series ?? []).map((item, index) => ({
              type: seriesType as 'bar' | 'column',
              name: item.name,
              color: categoryColors[index % categoryColors.length],
              negativeColor,
              data: item.data,
              borderRadius: { radius: sheet.barRadius, where: 'end' as const },
            }))
          : chart === 'bar'
            ? ([
                ...(minValue >= 0
                  ? [
                      {
                        type: seriesType as 'bar' | 'column',
                        name: '',
                        zIndex: 0,
                        grouping: false,
                        enableMouseTracking: false,
                        showInLegend: false,
                        borderWidth: 0,
                        borderRadius: { radius: sheet.barRadius, where: 'all' },
                        dataLabels: { enabled: false },
                        data: barTrackData,
                      },
                    ]
                  : []),
                {
                  type: seriesType as 'bar' | 'column',
                  name: valueLabel,
                  color,
                  zIndex: 1,
                  enableMouseTracking: true,
                  grouping: false,
                  borderWidth: 0,
                  borderRadius: { radius: sheet.barRadius, where: 'all' },
                  dataLabels: { enabled: sheet.showValues },
                  data: barValueData.map((point) =>
                    point.y < 0 ? { ...point, color: negativeColor } : point,
                  ),
                },
                ...(sheet.showMaxIndicator && selectedMaxBar
                  ? [
                      {
                        type: 'scatter' as const,
                        name: '',
                        data: [{ x: maxIndex, y: selectedMaxBar.value }],
                        color,
                        zIndex: 12,
                        enableMouseTracking: false,
                        showInLegend: false,
                        marker: {
                          radius: 7,
                          fillColor: color,
                          lineColor: '#ffffff',
                          lineWidth: 3,
                          symbol: 'circle',
                        },
                        dataLabels: {
                          enabled: true,
                          format: new Intl.NumberFormat(locale, {
                            notation: 'compact',
                            maximumFractionDigits: 1,
                          }).format(selectedMaxBar.value),
                          shape: 'callout',
                          backgroundColor: '#ffffff',
                          borderColor: '#dce6f4',
                          borderWidth: 1,
                          borderRadius: 8,
                          padding: 8,
                          y: -24,
                          style: { color: '#17243a', fontWeight: '700', textOutline: 'none' },
                          crop: false,
                          overflow: 'allow',
                        },
                      },
                    ]
                  : []),
              ] as Highcharts.SeriesOptionsType[])
            : chart === 'heatmap'
              ? [
                  {
                    type: 'heatmap',
                    name: valueLabel,
                    data: rows.map(({ value }, index) => [index, 0, value]),
                    borderWidth: 2,
                    borderColor: surface,
                  },
                ]
              : ([
                  {
                    type: seriesType,
                    name: valueLabel,
                    color,
                    ...(['line', 'spline'].includes(chart) ? { negativeColor } : {}),
                    ...(['line', 'area'].includes(chart)
                      ? { dataLabels: lineValueDataLabels }
                      : {}),
                    data: chartRows.map(({ label, value }, index) => ({
                      name: label,
                      y: value,
                      color:
                        chart === 'pie' || chart === 'donut'
                          ? glassColor(
                              sheet.pieSliceColors[label] ??
                                categoryColors[index % categoryColors.length],
                            )
                          : undefined,
                    })),
                  },
                ] as Highcharts.SeriesOptionsType[]),
  };
  if (chart === 'line' || chart === 'area') {
    const extremaSeries: Highcharts.SeriesOptionsType[] = [
      ...(sheet.showMaxIndicator && Number.isFinite(maxValue)
        ? [
            {
              type: 'scatter' as const,
              name: '',
              data: [
                {
                  x: groupedLine ? categories.indexOf(rows[maxIndex]?.values[0] ?? '') : maxIndex,
                  y: maxValue,
                },
              ],
              color,
              zIndex: 5,
              enableMouseTracking: false,
              showInLegend: false,
              dataLabels: { enabled: false },
              marker: {
                radius: 5,
                fillColor: color,
                lineColor: surface,
                lineWidth: 2,
                symbol: 'circle',
              },
            },
          ]
        : []),
      ...(sheet.showMinIndicator && Number.isFinite(minValue)
        ? [
            {
              type: 'scatter' as const,
              name: '',
              data: [
                {
                  x: groupedLine ? categories.indexOf(rows[minIndex]?.values[0] ?? '') : minIndex,
                  y: minValue,
                },
              ],
              color: withOpacity(color, 0.52),
              zIndex: 5,
              enableMouseTracking: false,
              showInLegend: false,
              dataLabels: { enabled: false },
              marker: {
                radius: 5,
                fillColor: withOpacity(color, 0.72),
                lineColor: surface,
                lineWidth: 2,
                symbol: 'circle',
              },
            },
          ]
        : []),
    ];
    options.series = [...(options.series ?? []), ...extremaSeries];
    options.yAxis = {
      ...(options.yAxis as Highcharts.YAxisOptions),
      plotLines: [
        ...zeroBaseline,
        ...(sheet.showMaxIndicator && Number.isFinite(maxValue)
          ? [
              {
                value: maxValue,
                color: withOpacity(color, 0.48),
                width: 1.5,
                dashStyle: 'ShortDash' as const,
                zIndex: 4,
              },
            ]
          : []),
        ...(sheet.showMinIndicator && Number.isFinite(minValue)
          ? [
              {
                value: minValue,
                color: withOpacity(color, 0.3),
                width: 1.5,
                dashStyle: 'ShortDash' as const,
                zIndex: 4,
              },
            ]
          : []),
      ],
    };
  }
  if (chart === 'bar' && !isStackedBar) {
    options.yAxis = {
      ...(options.yAxis as Highcharts.YAxisOptions),
      plotLines: [
        ...zeroBaseline,
        ...buildBarReferenceLines(
          sheet,
          sheet.showMaxIndicator ? selectedMaxBar?.value : undefined,
        ),
      ],
    };
  }
  if (chart === 'area' && options.plotOptions?.series && !groupedLine) {
    options.chart = { ...options.chart, type: 'areaspline' };
    options.series = [
      {
        type: 'areaspline',
        name: valueLabel,
        color,
        negativeColor,
        negativeFillColor: withOpacity(negativeColor, 0.22),
        lineWidth: sheet.lineWidth,
        dashStyle: sheet.lineStyle,
        fillColor: {
          linearGradient: { x1: 0, y1: 0, x2: 0, y2: 1 },
          stops: [
            [0, withOpacity(color, 0.34)],
            [1, withOpacity(color, 0.015)],
          ],
        },
        marker: {
          enabled: sheet.pointRadius > 0,
          radius: sheet.pointRadius,
          symbol: sheet.markerShape,
          lineColor: surface,
          lineWidth: 2,
          states: { hover: { radius: Math.max(6, sheet.pointRadius + 3) } },
        },
        dataLabels: lineValueDataLabels,
        threshold: 0,
        data: chartRows.map(({ value }) => value),
      },
      ...(options.series ?? []).filter(
        (series) => (series as Highcharts.SeriesOptionsType).type === 'scatter',
      ),
    ];
  }
  const resultTabs = (
    <div
      className="flex flex-none items-center gap-[0.2rem] border-b border-(--nb-border) bg-[#f8fafc] px-[0.65rem] [&>button]:inline-flex [&>button]:min-h-[2.65rem] [&>button]:cursor-pointer [&>button]:items-center [&>button]:justify-center [&>button]:gap-[0.45rem] [&>button]:border-0 [&>button]:border-b-2 [&>button]:border-transparent [&>button]:bg-transparent [&>button]:px-[0.85rem] [&>button]:text-[0.8rem] [&>button]:text-(--nb-muted) [&>button:disabled]:cursor-not-allowed [&>button:disabled]:opacity-[0.42] [&>button[aria-selected=true]]:border-(--nb-accent) [&>button[aria-selected=true]]:font-[650] [&>button[aria-selected=true]]:text-(--nb-accent) [.nb-workbook-sheet_.nb-workbook-result-header_&]:border-0 [.nb-workbook-sheet_.nb-workbook-result-header_&]:bg-transparent [.nb-workbook-sheet_.nb-workbook-result-header_&]:p-0 [.nb-workbook-sheet_.nb-workbook-result-header_&]:[&>button]:min-h-[2.45rem]"
      role="tablist"
      aria-label={t('chartPanelViews')}
    >
      {(
        [
          { id: 'plot', label: 'plotTab', Icon: ChartNoAxesCombined },
          { id: 'data', label: 'dataTab', Icon: Table2 },
          { id: 'query', label: 'sqlTab', Icon: Code2 },
        ] as const
      ).map(({ id, label, Icon }) => (
        <button
          key={id}
          id={`workbook-result-tab-${id}`}
          type="button"
          role="tab"
          aria-selected={activeTab === id}
          aria-label={t(label)}
          title={t(label)}
          aria-controls={`workbook-result-panel-${id}`}
          disabled={id === 'query' && !resolvedResult?.query}
          onClick={() => {
            if (id !== 'plot') setChartSize(null);
            setActiveTab(id);
          }}
        >
          <Icon size={15} aria-hidden />
          <span className="sr-only">{t(label)}</span>
        </button>
      ))}
    </div>
  );
  return (
    <div
      className={
        dashboard
          ? 'nb-workbook-result nb-workbook-result--dashboard flex! grid min-h-0 min-w-0 flex-1 grid-rows-[auto_minmax(0,1fr)_auto] flex-col bg-transparent! [.nb-workbook-dashboard-detail_.nb-workbook-widget>&]:w-full [.nb-workbook-sheet_&]:relative [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-1 [.nb-workbook-sheet_&]:flex-col'
          : 'nb-workbook-result grid min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] [.nb-workbook-dashboard-detail_.nb-workbook-widget>&]:w-full [.nb-workbook-sheet_&]:relative [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-1 [.nb-workbook-sheet_&]:flex-col'
      }
    >
      <div>
        {!dashboard && chart === 'pie' && rows.length > 5 && (
          <p
            className="flex justify-end border-b border-(--nb-border) bg-[#f7f9fc] px-1 [.nb-workbook-sheet_&]:hidden"
            role="status"
          >
            {t('pieCategoryGuidance')}
          </p>
        )}
        {dashboard ? null : header ? (
          <div className="nb-workbook-result-header [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-w-0 [.nb-workbook-sheet_&]:flex-none [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-between [.nb-workbook-sheet_&]:gap-4 [.nb-workbook-sheet_&]:border-b [.nb-workbook-sheet_&]:border-[#e8eef6]">
            {header}
            {resultTabs}
          </div>
        ) : (
          resultTabs
        )}
      </div>
      {activeTab === 'query' ? (
        <div
          id="workbook-result-panel-query"
          className="flex min-h-0 min-w-0 overflow-hidden p-3 [.nb-workbook-sheet_&]:flex-col"
          role="tabpanel"
          aria-labelledby="workbook-result-tab-query"
        >
          <SqlEditorPanel query={resolvedResult?.query ?? ''} label={t('viewQuery')} />
        </div>
      ) : activeTab === 'data' ? (
        <div
          id="workbook-result-panel-data"
          className="min-h-0 min-w-0 [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:overflow-auto"
          role="tabpanel"
          aria-labelledby="workbook-result-tab-data"
        >
          {dataTable}
        </div>
      ) : (
        <div
          id="workbook-result-panel-plot"
          className="nb-workbook-chart relative h-full min-h-52 min-w-0 p-[0.35rem] [.nb-workbook-result--dashboard_&]:@container [.nb-workbook-result--dashboard_&]:flex [.nb-workbook-result--dashboard_&]:h-auto [.nb-workbook-result--dashboard_&]:min-h-0 [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-result--dashboard_&]:flex-col [.nb-workbook-result--dashboard_&]:overflow-hidden [.nb-workbook-result--dashboard_&]:bg-transparent! [.nb-workbook-sheet_&]:@container [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-h-0 [.nb-workbook-sheet_&]:flex-1 [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:justify-start [.nb-workbook-sheet_&]:overflow-hidden [.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border [.nb-workbook-sheet_&]:border-white/88 [.nb-workbook-sheet_&]:bg-[linear-gradient(145deg,rgba(255,255,255,0.86),rgba(237,244,255,0.72))] [.nb-workbook-sheet_&]:shadow-[inset_0_1px_0_rgba(255,255,255,0.96),inset_0_0_0_1px_rgba(148,163,184,0.08),0_12px_30px_rgba(40,67,110,0.055)] [.nb-workbook-sheet_&]:backdrop-blur-[18px] [.nb-workbook-sheet_&]:backdrop-saturate-[1.12]"
          role="tabpanel"
          aria-labelledby="workbook-result-tab-plot"
          aria-label={chartLabel}
          aria-describedby={
            sheet.showLegend && ['pie', 'donut'].includes(chart) ? legendId : undefined
          }
        >
          {chart === 'text' ? (
            <div
              className="grid h-full w-full place-items-center text-[clamp(2rem,5vw,3.5rem)] font-bold [.nb-workbook-result--dashboard_&]:min-h-0 [.nb-workbook-result--dashboard_&]:min-w-0 [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-result--dashboard_&]:overflow-auto"
              style={{ color: sheet.color }}
            >
              {displayedValue}
            </div>
          ) : chart === 'table' ? (
            dataTable
          ) : missingStackDimensions ? (
            <p
              className="nb-workbook-empty grid min-h-44 place-content-center justify-items-center gap-[0.55rem] p-4 text-center text-(--nb-muted) [&_svg]:text-[#6377af] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-center [.nb-workbook-sheet_&]:gap-3 [.nb-workbook-sheet_&]:rounded-[14px] [.nb-workbook-sheet_&]:bg-[#f8faff] [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:h-auto [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:w-[min(260px,55%)] [.nb-workbook-sheet_.nb-workbook-plot>&]:min-h-65 [.nb-workbook-sheet_.nb-workbook-plot>&]:flex-1"
              role="status"
            >
              {t('barStackNeedsDimensions')}
            </p>
          ) : invalidPercentValues ? (
            <p
              className="nb-workbook-empty grid min-h-44 place-content-center justify-items-center gap-[0.55rem] p-4 text-center text-(--nb-muted) [&_svg]:text-[#6377af] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-center [.nb-workbook-sheet_&]:gap-3 [.nb-workbook-sheet_&]:rounded-[14px] [.nb-workbook-sheet_&]:bg-[#f8faff] [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:h-auto [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:w-[min(260px,55%)] [.nb-workbook-sheet_.nb-workbook-plot>&]:min-h-65 [.nb-workbook-sheet_.nb-workbook-plot>&]:flex-1"
              role="status"
            >
              {t('barPercentRequiresNonNegative')}
            </p>
          ) : pieHasInvalidValues ? (
            <p
              className="nb-workbook-empty grid min-h-44 place-content-center justify-items-center gap-[0.55rem] p-4 text-center text-(--nb-muted) [&_svg]:text-[#6377af] [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:items-center [.nb-workbook-sheet_&]:justify-center [.nb-workbook-sheet_&]:gap-3 [.nb-workbook-sheet_&]:rounded-[14px] [.nb-workbook-sheet_&]:bg-[#f8faff] [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:h-auto [.nb-workbook-sheet_&]:[&_.app-empty-illustration]:w-[min(260px,55%)] [.nb-workbook-sheet_.nb-workbook-plot>&]:min-h-65 [.nb-workbook-sheet_.nb-workbook-plot>&]:flex-1"
              role="status"
            >
              {t('pieRequiresPositiveValues')}
            </p>
          ) : (
            <div
              className={
                ['pie', 'donut'].includes(chart)
                  ? 'nb-workbook-pie-layout flex h-full min-h-0 w-full min-w-0 items-center gap-[clamp(0.75rem,3vw,2rem)] @max-[32rem]:flex-col [&>div:first-child]:h-full [&>div:first-child]:w-0 [&>div:first-child]:min-w-0 [&>div:first-child]:flex-1 @max-[32rem]:[&>div:first-child]:h-auto @max-[32rem]:[&>div:first-child]:w-full [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-result--dashboard_&]:overflow-hidden [.nb-workbook-sheet_&]:flex-1'
                  : 'nb-workbook-chart-stage [.nb-workbook-result--dashboard_&]:flex [.nb-workbook-result--dashboard_&]:min-h-0 [.nb-workbook-result--dashboard_&]:min-w-0 [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-result--dashboard_&]:flex-col [.nb-workbook-result--dashboard_&]:bg-transparent! [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-h-0 [.nb-workbook-sheet_&]:min-w-0 [.nb-workbook-sheet_&]:flex-1 [.nb-workbook-sheet_&]:flex-col'
              }
            >
              <div
                ref={attachChartCanvas}
                className="nb-workbook-chart-canvas [.nb-workbook-result--dashboard_&]:flex [.nb-workbook-result--dashboard_&]:min-h-0 [.nb-workbook-result--dashboard_&]:min-w-0 [.nb-workbook-result--dashboard_&]:flex-1 [.nb-workbook-result--dashboard_&]:flex-col [.nb-workbook-result--dashboard_&]:overflow-hidden [.nb-workbook-result--dashboard_&]:bg-transparent! [.nb-workbook-sheet_&]:flex [.nb-workbook-sheet_&]:min-h-0 [.nb-workbook-sheet_&]:min-w-0 [.nb-workbook-sheet_&]:flex-1 [.nb-workbook-sheet_&]:flex-col [.nb-workbook-sheet_&]:overflow-hidden"
              >
                {chartSize && (
                  <Chart
                    key={`${chart}:${sheet.circularChartVariant}:${sheet.barChartVariant}`}
                    options={options}
                  />
                )}
              </div>
              {sheet.showLegend && ['pie', 'donut'].includes(chart) && (
                <ul
                  id={legendId}
                  className="m-0 flex max-h-full max-w-48 min-w-36 flex-[0_1_12rem] list-none flex-col gap-[0.55rem] overflow-auto px-1 py-3 text-[#64748b] @max-[32rem]:max-h-32 @max-[32rem]:w-full @max-[32rem]:max-w-none @max-[32rem]:flex-none"
                  aria-label={t('showLegend')}
                  dir={locale === 'fa' ? 'rtl' : 'ltr'}
                >
                  {rows.map((row, index) => (
                    <li key={`${row.label}-${row.value}`}>
                      {(() => {
                        const share = pieTotal > 0 ? Math.max(0, row.value / pieTotal) : 0;
                        const sliceColor =
                          sheet.pieSliceColors[row.label] ??
                          categoryColors[index % categoryColors.length];

                        const percentage = percentageFormat.format(share);

                        return (
                          <button
                            type="button"
                            className="grid w-full min-w-0 cursor-pointer gap-[0.4rem] rounded-[0.8rem] border border-white/82 bg-[linear-gradient(135deg,rgba(247,250,255,0.9),rgba(226,233,243,0.72))] px-[0.6rem] py-2 [text-align:inherit] text-[0.74rem] leading-[1.35] shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_3px_10px_rgba(37,57,91,0.06)] backdrop-blur-md backdrop-saturate-[1.15] hover:border-white/98 hover:shadow-[0_0_0_1px_rgba(59,130,246,0.2),0_5px_14px_rgba(37,57,91,0.1),inset_0_1px_0_rgba(255,255,255,0.95)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3b82f6] aria-pressed:border-white/98 aria-pressed:shadow-[0_0_0_1px_rgba(59,130,246,0.2),0_5px_14px_rgba(37,57,91,0.1),inset_0_1px_0_rgba(255,255,255,0.95)]"
                            dir="ltr"
                            aria-pressed={sheet.selectedPieSlice === row.label}
                            aria-label={`${row.label}: ${percentage}`}
                            title={row.label}
                            onClick={() => onEdit?.({ selectedPieSlice: row.label })}
                          >
                            <span className="flex min-w-0 items-center gap-[0.45rem]">
                              <span
                                className="size-[0.55rem] flex-none rounded-full shadow-[0_0_0_3px_rgba(255,255,255,0.6),0_1px_4px_rgba(31,48,77,0.16)]"
                                style={{ backgroundColor: sliceColor }}
                                aria-hidden="true"
                              />
                              <bdi className="min-w-0 flex-1 truncate text-[0.74rem] font-[650] text-[#263650]">
                                {row.label}
                              </bdi>
                              <span className="flex-none text-[0.7rem] font-bold text-[#33425e] tabular-nums">
                                {percentage}
                              </span>
                            </span>
                            <span
                              className="relative block h-[0.35rem] overflow-hidden rounded-full border border-white/88 bg-[linear-gradient(180deg,rgba(217,225,238,0.62),rgba(233,238,247,0.8))] shadow-[inset_0_1px_2px_rgba(31,48,77,0.09)]"
                              aria-hidden="true"
                            >
                              <span
                                className="block h-full min-w-[0.18rem] rounded-full shadow-[inset_0_1px_0_rgba(255,255,255,0.54),0_1px_3px_rgba(31,48,77,0.12)] transition-[width] duration-220 ease-[cubic-bezier(0.2,0.75,0.25,1)]"
                                style={{
                                  width: `${share * 100}%`,
                                  background: `linear-gradient(180deg, ${adjustColor(sliceColor, 0.2)}, ${sliceColor}, ${adjustColor(sliceColor, -0.05)})`,
                                }}
                              />
                            </span>
                          </button>
                        );
                      })()}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
      {activeTab === 'plot' &&
        ['bar', 'horizontalBar', 'line', 'spline', 'area'].includes(chart) &&
        (queryResult === undefined || onOrderDirectionChange) && (
          <div className="flex flex-none justify-end px-2 pb-1">
            <ChartSortControl
              chartType={chart}
              value={queryResult === undefined ? previewOrder : (orderDirection ?? 'asc')}
              onChange={
                queryResult === undefined
                  ? setPreviewOrder
                  : (onOrderDirectionChange ?? setPreviewOrder)
              }
            />
          </div>
        )}
    </div>
  );
}
