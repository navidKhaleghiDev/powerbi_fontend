import { useMutation, useQuery } from '@tanstack/react-query';
import { BarChart3, ChartLine, ChartPie, Eye, Hash, Plus, Table2, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslations } from 'use-intl';

import { ChartSortControl } from '@/features/charts/components/ChartSortControl';
import {
  queryKpi,
  type KpiAggregation,
  type KpiChartType,
  type KpiFilterOperator,
  type KpiOrderDirection,
  type KpiTable,
} from '@/features/kpis/api/kpi-api';
import {
  isValidChart,
  isValidKpiQuery,
  parseChartInfo,
  toKpiQuery,
  type ChartDraft,
  type FilterDraft,
} from '@/features/kpis/lib/chart-draft';
import { KpiResultView } from '@/features/kpis/organisms/KpiResultView';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Radio, RadioGroup } from '@/shared/ui/atoms/radio/radio';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Typography } from '@/shared/ui/atoms/typography/typography';

const aggregations: KpiAggregation[] = ['sum', 'avg', 'min', 'max', 'count', 'uniqExact'];
const chartTypes: KpiChartType[] = ['bar', 'line', 'pie', 'table', 'number'];
const chartIcons = { bar: BarChart3, line: ChartLine, pie: ChartPie, table: Table2, number: Hash };
const isNumericColumn = (type: string): boolean =>
  /(?:U?Int\d+|Float\d+|Decimal(?:\d+)?\()/.test(type);
const operators: KpiFilterOperator[] = [
  'eq',
  'ne',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'not_in',
  'like',
  'is_null',
  'is_not_null',
];

interface KpiChartEditorProps {
  chart: ChartDraft;
  tables: KpiTable[];
  onChange: (chart: ChartDraft) => void;
  onRemove?: () => void;
  embedded?: boolean;
}

export function KpiChartEditor({
  chart,
  tables,
  onChange,
  onRemove,
  embedded = false,
}: KpiChartEditorProps) {
  const t = useTranslations('kpis');
  const a = useTranslations('analytics');
  const id = useId();
  const [previewRequested, setPreviewRequested] = useState(false);
  const [orderDirection, setOrderDirection] = useState<KpiOrderDirection>('asc');
  const manualPreview = useMutation({
    mutationFn: (direction: KpiOrderDirection) =>
      queryKpi({ ...toKpiQuery(chart), order_direction: direction }),
  });
  const source = tables.find((table) => table.name === chart.table_name);
  const previewQuery = { ...toKpiQuery(chart), order_direction: orderDirection };
  const canAutoPreview = embedded && previewRequested && Boolean(source) && isValidKpiQuery(chart);
  const autoPreview = useQuery({
    queryKey: ['kpi-widget-preview', previewQuery],
    queryFn: ({ signal }) => queryKpi(previewQuery, signal),
    enabled: canAutoPreview,
    retry: false,
  });
  const waitingForSource = embedded && !source;
  const joined = tables.find((table) => table.name === chart.join_table_name);
  const fields = [
    ...(source?.columns.map((column) => ({
      value: joined ? `source.${column.name}` : column.name,
      label: column.name,
      type: column.type,
    })) ?? []),
    ...(joined?.columns.map((column) => ({
      value: `joined.${column.name}`,
      label: `${joined.name}.${column.name}`,
      type: column.type,
    })) ?? []),
  ];
  const change = (patch: Partial<ChartDraft>) => {
    manualPreview.reset();
    onChange({ ...chart, ...patch });
  };
  const changeFilter = (filterId: string, patch: Partial<FilterDraft>) =>
    change({
      filters: chart.filters.map((filter) =>
        filter.id === filterId ? { ...filter, ...patch } : filter,
      ),
    });
  const tableField = (
    <label className={`grid min-w-0 gap-1 text-sm ${embedded ? 'md:col-span-1' : ''}`}>
      {t('table')}
      <SelectField
        required
        value={chart.table_name}
        onValueChange={(selectedValue) =>
          change({
            table_name: selectedValue,
            dimension: '',
            measure: '',
            join_table_name: '',
            join_left_column: '',
            join_right_column: '',
            filters: [],
          })
        }
      >
        <SelectOption value="">{t('choose')}</SelectOption>
        {tables.map((table) => (
          <SelectOption key={table.name} value={table.name}>
            {table.name}
          </SelectOption>
        ))}
      </SelectField>
    </label>
  );
  const measureHelpId = `${id}-measure-help`;
  const measureField = (
    <div className={`grid min-w-0 gap-1 text-sm ${embedded ? 'md:col-span-2' : ''}`}>
      <label htmlFor={`${id}-measure`}>{t('measure')}</label>
      <SelectField
        id={`${id}-measure`}
        aria-describedby={embedded ? measureHelpId : undefined}
        required={chart.aggregation !== 'count'}
        disabled={!source}
        value={chart.measure}
        onValueChange={(selectedValue) => change({ measure: selectedValue })}
      >
        <SelectOption value="">{t('noMeasure')}</SelectOption>
        {fields
          .filter(
            (field) => !['sum', 'avg'].includes(chart.aggregation) || isNumericColumn(field.type),
          )
          .map((field) => (
            <SelectOption key={field.value} value={field.value}>
              {field.label}
            </SelectOption>
          ))}
      </SelectField>
      {embedded && (
        <p id={measureHelpId} className="text-xs leading-relaxed text-slate-500">
          {t('measureHelp')}
        </p>
      )}
    </div>
  );
  const dimensionHelpId = `${id}-dimension-help`;
  const dimensionField = (
    <div className="grid min-w-0 gap-1 text-sm">
      <label htmlFor={`${id}-dimension`}>{t('dimension')}</label>
      <SelectField
        id={`${id}-dimension`}
        aria-describedby={embedded ? dimensionHelpId : undefined}
        required
        disabled={!source}
        value={chart.dimension}
        onValueChange={(selectedValue) => change({ dimension: selectedValue })}
      >
        <SelectOption value="">{t('choose')}</SelectOption>
        {fields.map((field) => (
          <SelectOption key={field.value} value={field.value}>
            {field.label}
          </SelectOption>
        ))}
      </SelectField>
      {embedded && (
        <p id={dimensionHelpId} className="text-xs leading-relaxed text-slate-500">
          {t('dimensionHelp')}
        </p>
      )}
    </div>
  );
  const aggregationHelpId = `${id}-aggregation-help`;
  const aggregationField = (
    <div className="grid min-w-0 gap-1 text-sm">
      <label htmlFor={`${id}-aggregation`}>{t('aggregation')}</label>
      <SelectField
        id={`${id}-aggregation`}
        aria-describedby={embedded ? aggregationHelpId : undefined}
        disabled={waitingForSource}
        value={chart.aggregation}
        onValueChange={(selectedValue) => {
          const aggregation = selectedValue as KpiAggregation;
          const selectedMeasure = fields.find((field) => field.value === chart.measure);
          change({
            aggregation,
            measure:
              ['sum', 'avg'].includes(aggregation) &&
              selectedMeasure &&
              !isNumericColumn(selectedMeasure.type)
                ? ''
                : chart.measure,
          });
        }}
      >
        {aggregations.map((aggregation) => (
          <SelectOption key={aggregation} value={aggregation}>
            {t(`aggregations.${aggregation}`)}
          </SelectOption>
        ))}
      </SelectField>
      {embedded && (
        <p
          id={aggregationHelpId}
          aria-live="polite"
          className="text-xs leading-relaxed text-slate-500"
        >
          {t(`aggregationDescriptions.${chart.aggregation}`)}
        </p>
      )}
    </div>
  );
  const chartTypeField = embedded ? (
    <fieldset className="kpi-chart-type-field md:col-span-2" disabled={waitingForSource}>
      <legend>{t('chartType')}</legend>
      <RadioGroup
        className="kpi-chart-type-options"
        aria-label={t('chartType')}
        name={`${id}-chart-type`}
        value={chart.chart_type}
        disabled={waitingForSource}
        onValueChange={(value) => {
          const selected = chartTypes.find((type) => type === value);
          if (selected) {
            change({ chart_type: selected });
            setPreviewRequested(true);
          }
        }}
      >
        {chartTypes.map((type) => {
          const Icon = chartIcons[type];
          return (
            <label key={type} className="kpi-chart-type-option">
              <Radio value={type} onClick={() => setPreviewRequested(true)} />
              <Icon size={22} aria-hidden="true" />
              <span>{t(`chartTypes.${type}`)}</span>
            </label>
          );
        })}
      </RadioGroup>
    </fieldset>
  ) : (
    <label className="grid gap-1 text-sm">
      {t('chartType')}
      <SelectField
        value={chart.chart_type}
        onValueChange={(selectedValue) => change({ chart_type: selectedValue as KpiChartType })}
      >
        {chartTypes.map((type) => (
          <SelectOption key={type} value={type}>
            {t(`chartTypes.${type}`)}
          </SelectOption>
        ))}
      </SelectField>
    </label>
  );
  const previewSection = (
    <div className="kpi-editor-preview space-y-3">
      <ChartSortControl
        chartType={chart.chart_type}
        value={orderDirection}
        onChange={(direction) => {
          setOrderDirection(direction);
          if (!embedded && manualPreview.data) manualPreview.mutate(direction);
        }}
      />
      {embedded ? (
        <>
          <Typography as="h4" variant={null} className="font-medium">
            {t('preview')}
          </Typography>
          {!previewRequested && (
            <p className="kpi-editor-empty">{t('editorSelectTypeForPreview')}</p>
          )}
          {previewRequested && !canAutoPreview && (
            <p className="kpi-editor-empty">{t('editorCompleteFields')}</p>
          )}
          {canAutoPreview && autoPreview.isPending && <p role="status">{t('loading')}</p>}
          {canAutoPreview && autoPreview.isError && <p role="alert">{autoPreview.error.message}</p>}
          {canAutoPreview && autoPreview.data && (
            <KpiResultView
              result={autoPreview.data}
              title={chart.title.trim() || t('preview')}
              kind={chart.chart_type}
            />
          )}
        </>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={!isValidChart(chart) || manualPreview.isPending}
            onClick={() => manualPreview.mutate(orderDirection)}
          >
            <Eye size={16} aria-hidden="true" />
            {t('preview')}
          </Button>
          {manualPreview.isPending && <p role="status">{t('loading')}</p>}
          {manualPreview.isError && <p role="alert">{manualPreview.error.message}</p>}
          {manualPreview.data && (
            <div aria-labelledby={id}>
              <Typography as="h4" variant={null} id={id} className="sr-only">
                {t('preview')}
              </Typography>
              <KpiResultView
                result={manualPreview.data}
                title={chart.title}
                kind={chart.chart_type}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
  return (
    <section
      className={
        embedded ? 'kpi-drawer-editor' : 'space-y-4 rounded-xl border border-slate-200 bg-white p-4'
      }
    >
      {!embedded && (
        <div className="kpi-editor-section-heading flex items-center justify-between gap-3">
          <Typography as="h3" variant={null} className="font-semibold">
            {t('chart')}
          </Typography>
          {onRemove && (
            <Button type="button" variant="ghost" onClick={onRemove}>
              {t('removeChart')}
            </Button>
          )}
        </div>
      )}
      <div className="kpi-editor-fields grid gap-3 md:grid-cols-2">
        <label className={`grid min-w-0 gap-1 text-sm ${embedded ? '' : 'md:col-span-2'}`}>
          {t(embedded ? 'widgetTitle' : 'chartTitle')}
          <Input
            required
            maxLength={100}
            value={chart.title}
            onChange={(event) => change({ title: event.target.value })}
          />
        </label>
        {embedded && tableField}
        {embedded && (
          <label className="grid min-w-0 gap-1 text-sm md:col-span-2">
            {a('widgetDescription')}
            <Input
              maxLength={500}
              value={chart.description}
              onChange={(event) => change({ description: event.target.value })}
            />
          </label>
        )}
        {embedded && measureField}
        {embedded && dimensionField}
        {embedded && aggregationField}
        {!embedded && chartTypeField}
        {!embedded && tableField}
        <fieldset className="min-w-0 space-y-2 md:col-span-2" disabled={waitingForSource}>
          <legend className="text-sm">{t('joinTable')}</legend>
          <RadioGroup
            className="kpi-join-options"
            aria-label={t('joinTable')}
            name={`${id}-join-table`}
            value={chart.join_table_name}
            disabled={waitingForSource}
            onValueChange={(name) =>
              change({
                join_table_name: name,
                dimension: '',
                measure: '',
                join_left_column: '',
                join_right_column: '',
                filters: [],
              })
            }
          >
            {[
              '',
              ...tables
                .filter((table) => table.name !== chart.table_name)
                .map((table) => table.name),
            ].map((name) => (
              <label key={name} className="kpi-join-option">
                <Radio value={name} disabled={!chart.table_name && name !== ''} />
                <span>{name || t('noJoin')}</span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
        {joined && (
          <>
            <label className="grid gap-1 text-sm">
              {t('joinType')}
              <SelectField
                value={chart.join_type}
                onValueChange={(selectedValue) =>
                  change({ join_type: selectedValue as 'INNER' | 'LEFT' })
                }
              >
                <SelectOption value="INNER">INNER</SelectOption>
                <SelectOption value="LEFT">LEFT</SelectOption>
              </SelectField>
            </label>
            <label className="grid gap-1 text-sm">
              {t('joinLeft')}
              <SelectField
                required
                value={chart.join_left_column}
                onValueChange={(selectedValue) => change({ join_left_column: selectedValue })}
              >
                <SelectOption value="">{t('choose')}</SelectOption>
                {source?.columns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.name}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
            <label className="grid gap-1 text-sm">
              {t('joinRight')}
              <SelectField
                required
                value={chart.join_right_column}
                onValueChange={(selectedValue) => change({ join_right_column: selectedValue })}
              >
                <SelectOption value="">{t('choose')}</SelectOption>
                {joined.columns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.name}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
          </>
        )}
        {embedded && chartTypeField}
        {embedded && chart.chart_type !== 'number' && (
          <>
            <label className="grid gap-1 text-sm">
              {a('xLabel')}
              <Input
                maxLength={100}
                value={chart.x_label}
                onChange={(event) => change({ x_label: event.target.value })}
              />
            </label>
            <label className="grid gap-1 text-sm">
              {a('yLabel')}
              <Input
                maxLength={100}
                value={chart.y_label}
                onChange={(event) => change({ y_label: event.target.value })}
              />
            </label>
          </>
        )}
        <label className="grid gap-1 text-sm">
          {t('customInfoJson')}
          <textarea
            className="min-h-28 w-full rounded-md border border-slate-300 bg-white p-2 font-mono text-sm text-slate-900"
            dir="ltr"
            spellCheck={false}
            value={chart.info_json}
            onChange={(event) => change({ info_json: event.target.value })}
            aria-invalid={parseChartInfo(chart.info_json) === null}
          />
          {parseChartInfo(chart.info_json) === null && (
            <span className="text-red-700">{t('customInfoJsonError')}</span>
          )}
        </label>
        {!embedded && dimensionField}
        {!embedded && aggregationField}
        {!embedded && measureField}
        {!embedded && (
          <label className="grid gap-1 text-sm">
            {t('limit')}
            <Input
              type="number"
              min={1}
              max={1000}
              value={chart.limit}
              onChange={(event) => change({ limit: Number(event.target.value) })}
            />
          </label>
        )}
      </div>
      {embedded && previewSection}
      <div className="kpi-editor-filters space-y-2">
        {embedded && <p className="kpi-editor-empty">{a('filterHelp')}</p>}
        <div className="flex items-center justify-between">
          <Typography as="h4" variant={null} className="font-medium">
            {t('filters')}
          </Typography>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!source || chart.filters.length >= 50}
            onClick={() =>
              change({
                filters: [
                  ...chart.filters,
                  { id: createId(), column: '', operator: 'eq', value: '' },
                ],
              })
            }
          >
            <Plus size={16} aria-hidden="true" />
            {t('addFilter')}
          </Button>
        </div>
        {embedded && chart.filters.length === 0 && (
          <p className="kpi-editor-empty">{t('editorNoFilters')}</p>
        )}
        {chart.filters.map((filter) => (
          <div
            key={filter.id}
            className="kpi-editor-filter-row grid gap-2 md:grid-cols-[1fr_1fr_1fr_auto]"
          >
            <SelectField
              aria-label={t('filterColumn')}
              value={filter.column}
              onValueChange={(selectedValue) => changeFilter(filter.id, { column: selectedValue })}
            >
              <SelectOption value="">{t('choose')}</SelectOption>
              {fields.map((field) => (
                <SelectOption key={field.value} value={field.value}>
                  {field.label}
                </SelectOption>
              ))}
            </SelectField>
            <SelectField
              aria-label={t('operator')}
              value={filter.operator}
              onValueChange={(selectedValue) =>
                changeFilter(filter.id, { operator: selectedValue as KpiFilterOperator })
              }
            >
              {operators.map((operator) => (
                <SelectOption key={operator} value={operator}>
                  {operator}
                </SelectOption>
              ))}
            </SelectField>
            <Input
              aria-label={t('value')}
              disabled={['is_null', 'is_not_null'].includes(filter.operator)}
              value={filter.value}
              onChange={(event) => changeFilter(filter.id, { value: event.target.value })}
              placeholder={
                ['in', 'not_in'].includes(filter.operator) ? t('commaValues') : t('value')
              }
            />
            <Button
              type="button"
              variant="ghost"
              aria-label={t('removeFilter')}
              onClick={() =>
                change({ filters: chart.filters.filter((item) => item.id !== filter.id) })
              }
            >
              <Trash2 size={16} aria-hidden="true" />
            </Button>
          </div>
        ))}
      </div>
      {!embedded && previewSection}
    </section>
  );
}
