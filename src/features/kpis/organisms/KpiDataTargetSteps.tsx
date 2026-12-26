import { Controller, useFormContext } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { useGetWorkbookSemanticTables } from '@/features/dashboards/api/local-workbook-api';
import {
  semanticCatalogTable,
  useGetSemanticModels,
} from '@/features/dashboards/api/saved-semantic-models';
import { isNumericColumn } from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { useGetIndicatorDates } from '@/features/kpis/api/indicator-api';
import { useGetMartColumns, useGetMarts, type KpiTable } from '@/features/kpis/api/kpi-api';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { KpiCombobox } from '@/features/kpis/molecules/KpiCombobox';
import { KpiFilterBuilder } from '@/features/kpis/molecules/KpiFilterBuilder';
import { KpiDraftSelect } from '@/features/kpis/organisms/KpiDraftSelect';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectOption } from '@/shared/ui/atoms/select/select';

import { KpiMeasureMethod, KpiMeasureTabs } from '../components/KpiMeasureMethod';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

const fieldClass = 'border-border-default bg-surface-default text-text-primary';

export function KpiDataSourceStep({ step }: { step: 'source' | 'settings' }) {
  const t = useTranslations('kpiCreate');
  const kpis = useTranslations('kpis');
  const {
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  const { draft, updateDraft } = useKpiCreate();
  const { catalog: tables } = useWorkbookCatalog();
  const { data: martsData, isError: martsError } = useGetMarts();
  const { data: martData, isError: martError } = useGetMartColumns(
    draft.tableName,
    draft.sourceType === 'mart' && Boolean(martsData?.marts.includes(draft.tableName)),
  );
  const { data: modelsData, isError: modelsError } = useGetSemanticModels(
    draft.sourceType === 'semantic',
  );
  const { data: semanticData, isError: semanticError } = useGetWorkbookSemanticTables(
    Number(draft.sourceId) > 0 ? Number(draft.sourceId) : null,
    draft.sourceType === 'semantic',
  );
  const columns =
    draft.sourceType === 'semantic'
      ? semanticData
        ? semanticCatalogTable(Number(draft.sourceId), semanticData).columns
        : []
      : (martData?.columns ??
        tables.data?.find((item) => item.name === draft.tableName)?.columns ??
        []);
  const sourceNames = [
    ...new Set([...(tables.data?.map((table) => table.name) ?? []), ...(martsData?.marts ?? [])]),
  ];
  return (
    <>
      {errors.name && (
        <p role="alert" className="text-xs text-red-700">
          {errors.name.message}
        </p>
      )}
      {step === 'source' && <KpiMeasureTabs />}
      {step === 'source' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <label
              htmlFor="indicator-source-type"
              className="text-sm font-medium text-text-secondary"
            >
              {t('sourceTitle')}
            </label>
            <KpiDraftSelect
              id="indicator-source-type"
              name="sourceType"
              className={fieldClass}
              onValueChange={() =>
                updateDraft({
                  sourceId: '',
                  tableName: '',
                  dimension: '',
                  measure: '',
                  customMeasureId: '',
                  customMeasureTitle: '',
                  measureOperator: '',
                  otherField: '',
                  filters: [],
                  filterTypes: {},
                })
              }
            >
              <SelectOption value="mart">{t('tableOrMart')}</SelectOption>
              <SelectOption value="semantic">{t('sourceSemantic')}</SelectOption>
            </KpiDraftSelect>
          </div>
          <div className="grid gap-2">
            <label htmlFor="indicator-source" className="text-sm font-medium text-text-secondary">
              {draft.sourceType === 'semantic' ? t('sourceSemantic') : kpis('table')}
            </label>
            <KpiDraftSelect
              aria-describedby={
                (draft.sourceType === 'semantic' ? errors.sourceId : errors.tableName)
                  ? 'indicator-source-error'
                  : undefined
              }
              id="indicator-source"
              name={draft.sourceType === 'semantic' ? 'sourceId' : 'tableName'}
              className={fieldClass}
              onValueChange={() =>
                updateDraft({
                  dimension: '',
                  measure: '',
                  customMeasureId: '',
                  customMeasureTitle: '',
                  measureOperator: '',
                  otherField: '',
                  filters: [],
                  filterTypes: {},
                })
              }
            >
              <SelectOption value="">{t('chooseSource')}</SelectOption>
              {draft.sourceType === 'semantic'
                ? modelsData?.map((model) => (
                    <SelectOption key={model.id} value={String(model.id)}>
                      {model.title}
                    </SelectOption>
                  ))
                : sourceNames.map((name) => (
                    <SelectOption key={name} value={name}>
                      {name}
                    </SelectOption>
                  ))}
            </KpiDraftSelect>
            <FieldError id="indicator-source-error">
              {(draft.sourceType === 'semantic' ? errors.sourceId : errors.tableName)?.message}
            </FieldError>
          </div>
        </div>
      )}
      {step === 'source' &&
        (tables.isError || martsError || modelsError || martError || semanticError) && (
          <p role="alert">{t('sourceLoadError')}</p>
        )}
      {step === 'source' && (
        <KpiMeasureMethod columns={columns}>
          <KpiCalculationFields columns={columns} />
        </KpiMeasureMethod>
      )}
      {step === 'settings' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <KpiAggregationField />
            <KpiDateColumnField columns={columns} />
          </div>
          <KpiPeriodStep />
          <div className="grid gap-4 sm:grid-cols-2">
            <KpiTargetStep />
          </div>
          <KpiFilterFields columns={columns} />
        </>
      )}
    </>
  );
}

interface CalculationProps {
  columns: KpiTable['columns'];
}

function KpiCalculationFields({ columns }: CalculationProps) {
  const kpis = useTranslations('kpis');
  const workbook = useTranslations('localWorkbook');
  const { draft, updateDraft } = useKpiCreate();
  const {
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="grid gap-2">
        <label htmlFor="indicator-measure" className="text-sm font-medium text-text-secondary">
          {kpis('measure')}
        </label>
        <KpiDraftSelect
          id="indicator-measure"
          name="measure"
          className={fieldClass}
          aria-describedby={errors.measure ? 'indicator-measure-error' : undefined}
        >
          <SelectOption value="">{kpis('choose')}</SelectOption>
          {columns.map((column) => (
            <SelectOption key={column.name} value={column.name}>
              {column.display_name || column.name}
            </SelectOption>
          ))}
        </KpiDraftSelect>
        <FieldError id="indicator-measure-error">{errors.measure?.message}</FieldError>
      </div>
      {draft.aggregation === 'sum' && (
        <div className="grid gap-2">
          <label htmlFor="indicator-operator" className="text-sm font-medium text-text-secondary">
            {workbook('measureCalculation')}
          </label>
          <KpiDraftSelect
            id="indicator-operator"
            name="measureOperator"
            className={fieldClass}
            onValueChange={(value) => {
              if (!value) updateDraft({ otherField: '' });
            }}
          >
            <SelectOption value="">{workbook('measureOnly')}</SelectOption>
            <SelectOption value="+">{workbook('measureAdd')}</SelectOption>
            <SelectOption value="-">{workbook('measureSubtract')}</SelectOption>
            <SelectOption value="*">{workbook('measureMultiply')}</SelectOption>
            <SelectOption value="/">{workbook('measureDivide')}</SelectOption>
          </KpiDraftSelect>
        </div>
      )}
      {draft.aggregation === 'sum' && draft.measureOperator && (
        <div className="grid gap-2">
          <label
            htmlFor="indicator-other-field"
            className="text-sm font-medium text-text-secondary"
          >
            {workbook('measureOtherField')}
          </label>
          <KpiDraftSelect
            id="indicator-other-field"
            name="otherField"
            className={fieldClass}
            aria-describedby={errors.otherField ? 'indicator-other-field-error' : undefined}
          >
            <SelectOption value="">{workbook('measureChooseField')}</SelectOption>
            {columns
              .filter((column) => isNumericColumn(column.type))
              .map((column) => (
                <SelectOption key={column.name} value={column.name}>
                  {column.display_name || column.name}
                </SelectOption>
              ))}
          </KpiDraftSelect>
          <FieldError id="indicator-other-field-error">{errors.otherField?.message}</FieldError>
        </div>
      )}
    </div>
  );
}

function KpiFilterFields({ columns }: CalculationProps) {
  const t = useTranslations('kpiCreate');
  const {
    control,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  const { updateDraft } = useKpiCreate();
  return (
    <div className="grid gap-2">
      <Controller
        name="filters"
        control={control}
        render={({ field }) => (
          <KpiFilterBuilder
            columns={columns.map((column) => ({
              ...column,
              label: column.display_name || column.name,
            }))}
            filters={field.value}
            onChange={(filters) => {
              field.onChange(filters);
              updateDraft({
                filterTypes: Object.fromEntries(
                  columns.map((column) => [column.name, column.type]),
                ),
              });
            }}
          />
        )}
      />
      <FieldError>{errors.filters ? t('validationFilters') : undefined}</FieldError>
    </div>
  );
}

function formatPeriod(value: string, granularity: KpiCreateDraft['granularity'], locale: string) {
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return value;
  const date = new Date(Date.UTC(year, month - 1, day));
  const language = locale === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US-u-ca-persian';
  if (granularity === 'quarter') {
    const parts = new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn', {
      timeZone: 'UTC',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(date);
    const monthNumber = Number(parts.find((part) => part.type === 'month')?.value);
    const persianYear = parts.find((part) => part.type === 'year')?.value;
    const season = Math.floor((monthNumber - 1) / 3);
    const names =
      locale === 'fa'
        ? ['بهار', 'تابستان', 'پاییز', 'زمستان']
        : ['Spring', 'Summer', 'Autumn', 'Winter'];
    return `${names[season] ?? ''} ${persianYear ? new Intl.NumberFormat(locale === 'fa' ? 'fa-IR' : 'en-US').format(Number(persianYear)) : ''}`.trim();
  }
  return new Intl.DateTimeFormat(language, {
    timeZone: 'UTC',
    year: 'numeric',
    ...(granularity === 'year' ? {} : { month: 'long' as const }),
    ...(granularity === 'day' || granularity === 'week' ? { day: 'numeric' as const } : {}),
  }).format(date);
}

export function KpiPeriodStep() {
  const t = useTranslations('kpiCreate');
  const locale = useLocale();
  const {
    control,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  const { draft, updateDraft } = useKpiCreate();
  const { data: dates, isLoading, isError, refetch } = useGetIndicatorDates(draft.granularity);
  return (
    <div className="grid gap-4">
      <div className="grid gap-2 sm:max-w-sm">
        <label htmlFor="indicator-granularity" className="text-sm font-medium text-text-secondary">
          {t('period')}
        </label>
        <KpiDraftSelect
          id="indicator-granularity"
          name="granularity"
          className={fieldClass}
          onValueChange={() => updateDraft({ period: '', comparison: '' })}
        >
          {(['day', 'week', 'month', 'quarter', 'year'] as const).map((value) => (
            <SelectOption key={value} value={value}>
              {t(`periodNames.${value}`)}
            </SelectOption>
          ))}
        </KpiDraftSelect>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {(['period', 'comparison'] as const).map((name) => (
          <div className="grid min-w-0 gap-2" key={name}>
            <label
              htmlFor={`indicator-${name}`}
              className="text-sm font-medium text-text-secondary"
            >
              {t(name === 'period' ? 'periodStart' : 'comparisonPeriod')}
            </label>
            <Controller
              control={control}
              name={name}
              render={({ field }) => (
                <KpiCombobox
                  id={`indicator-${name}`}
                  value={field.value}
                  clearLabel={name === 'comparison' ? t('clearComparison') : undefined}
                  inputRef={field.ref}
                  onBlur={field.onBlur}
                  onValueChange={field.onChange}
                  disabled={isLoading || isError}
                  aria-invalid={name === 'period' && Boolean(errors.period)}
                  aria-describedby={
                    name === 'period' && errors.period ? 'indicator-period-error' : undefined
                  }
                >
                  <SelectOption value="">
                    {isLoading ? t('periodLoading') : t('choosePeriod')}
                  </SelectOption>
                  {(dates ?? []).map((value) => (
                    <SelectOption key={value} value={value}>
                      {formatPeriod(value, draft.granularity, locale)}
                    </SelectOption>
                  ))}
                </KpiCombobox>
              )}
            />
            {name === 'period' && (
              <FieldError id="indicator-period-error">{errors.period?.message}</FieldError>
            )}
          </div>
        ))}
      </div>
      {dates && dates.length === 0 && (
        <p className="text-sm text-text-tertiary">{t('periodEmpty')}</p>
      )}
      {isError && (
        <div role="alert" className="text-sm text-text-danger">
          <p>{t('periodLoadError')}</p>
          <button type="button" className="text-text-link underline" onClick={() => void refetch()}>
            {t('periodRetry')}
          </button>
        </div>
      )}
    </div>
  );
}

export function KpiTargetStep() {
  const t = useTranslations('kpiCreate');
  const {
    register,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  return (
    <div className="grid gap-2">
      <label htmlFor="indicator-target" className="text-sm font-medium text-text-secondary">
        {t('targetValue')}
      </label>
      <Input
        id="indicator-target"
        className={`h-9 rounded-md ${KPI_LIGHT_FIELD_CLASS}`}
        type="number"
        step="1"
        aria-invalid={Boolean(errors.targetValue)}
        aria-describedby={errors.targetValue ? 'indicator-target-error' : undefined}
        {...register('targetValue')}
      />
      <FieldError id="indicator-target-error">{errors.targetValue?.message}</FieldError>
    </div>
  );
}

function KpiDateColumnField({ columns }: CalculationProps) {
  const t = useTranslations('kpiCreate');
  const kpis = useTranslations('kpis');
  const {
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  return (
    <div className="grid gap-2">
      <label htmlFor="indicator-date-column" className="text-sm font-medium text-text-secondary">
        {t('dateColumn')}
      </label>
      <KpiDraftSelect
        id="indicator-date-column"
        name="dimension"
        className={fieldClass}
        aria-describedby={errors.dimension ? 'indicator-dimension-error' : undefined}
      >
        <SelectOption value="">{kpis('choose')}</SelectOption>
        {columns
          .filter((column) => /date/i.test(column.type))
          .map((column) => (
            <SelectOption key={column.name} value={column.name}>
              {column.display_name || column.name}
            </SelectOption>
          ))}
      </KpiDraftSelect>
      <FieldError id="indicator-dimension-error">{errors.dimension?.message}</FieldError>
    </div>
  );
}

function KpiAggregationField() {
  const kpis = useTranslations('kpis');
  const { updateDraft } = useKpiCreate();
  return (
    <div className="grid gap-2">
      <label htmlFor="indicator-aggregation" className="text-sm font-medium text-text-secondary">
        {kpis('aggregation')}
      </label>
      <KpiDraftSelect
        id="indicator-aggregation"
        name="aggregation"
        className={fieldClass}
        onValueChange={(value) => {
          if (value !== 'sum') updateDraft({ measureOperator: '', otherField: '' });
        }}
      >
        {(['sum', 'avg', 'min', 'max', 'count', 'uniqExact'] as const).map((value) => (
          <SelectOption key={value} value={value}>
            {kpis(`aggregations.${value}`)}
          </SelectOption>
        ))}
      </KpiDraftSelect>
    </div>
  );
}
