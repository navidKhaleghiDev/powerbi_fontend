import { useState } from 'react';
import { Controller, useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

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
import { KpiDatePicker } from '@/features/kpis/molecules/KpiDatePicker';
import { KpiFilterBuilder } from '@/features/kpis/molecules/KpiFilterBuilder';
import { KpiDraftSelect } from '@/features/kpis/organisms/KpiDraftSelect';
import { Button } from '@/shared/ui/atoms/button/button';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectOption } from '@/shared/ui/atoms/select/select';
import { SegmentedTabs } from '@/shared/ui/molecules/segmented-tabs/segmented-tabs';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

const fieldClass = 'border-border-default bg-surface-default text-text-primary';

export function KpiDataSourceStep() {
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
      {(tables.isError || martsError || modelsError || martError || semanticError) && (
        <p role="alert">{t('sourceLoadError')}</p>
      )}
      <KpiCalculationFields columns={columns} />
      <KpiPeriodStep />
      <div className="grid gap-4 sm:grid-cols-2">
        <KpiTargetStep />
      </div>
      <KpiFilterFields columns={columns} />
    </>
  );
}

interface CalculationProps {
  columns: KpiTable['columns'];
}

function KpiCalculationFields({ columns }: CalculationProps) {
  const t = useTranslations('kpiCreate');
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
          {draft.measureOperator && (
            <button
              type="button"
              className="w-fit text-sm text-text-link"
              onClick={() => updateDraft({ measureOperator: '', otherField: '' })}
            >
              {workbook('measureOnly')}
            </button>
          )}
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

export function KpiPeriodStep() {
  const [offset, setOffset] = useState(0);
  const t = useTranslations('kpiCreate');
  const {
    control,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  const { draft, updateDraft } = useKpiCreate();
  const { data: datesData, isError: datesError } = useGetIndicatorDates(draft.granularity, offset);
  const tabs = (
    [
      ['day', 'روز'],
      ['week', 'هفته'],
      ['month', 'ماه'],
      ['quarter', 'فصل'],
      ['year', 'سال'],
    ] as const
  ).map(([value, label]) => ({ value, label }));
  const availableDates = new Set(datesData?.results ?? []);
  return (
    <div className="grid gap-4">
      <span className="text-sm font-medium text-text-secondary">{t('period')}</span>
      <SegmentedTabs
        ariaLabel={t('period')}
        idPrefix="indicator-granularity"
        tabs={tabs}
        value={draft.granularity}
        onValueChange={(granularity) => {
          updateDraft({ granularity, period: '', comparison: '' });
          setOffset(0);
        }}
      />
      <div
        role="tabpanel"
        id={`indicator-granularity-${draft.granularity}-panel`}
        aria-labelledby={`indicator-granularity-${draft.granularity}-tab`}
        className="grid gap-4 sm:grid-cols-2"
      >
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
                <KpiDatePicker
                  id={`indicator-${name}`}
                  value={field.value}
                  inputRef={field.ref}
                  onBlur={field.onBlur}
                  onChange={field.onChange}
                  availableDates={availableDates}
                  placeholder={t('chooseDate')}
                  invalid={name === 'period' && Boolean(errors.period)}
                />
              )}
            />
            {name === 'comparison' && draft.comparison && (
              <button
                type="button"
                className="w-fit text-sm text-text-link"
                onClick={() => updateDraft({ comparison: '' })}
              >
                {t('clearComparison')}
              </button>
            )}
            {name === 'period' && <FieldError>{errors.period?.message}</FieldError>}
          </div>
        ))}
      </div>
      {datesError && <p role="alert">{t('periodLoadError')}</p>}
      <nav className="flex flex-wrap items-center gap-3" aria-label={t('periodPages')}>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t('previousPeriods')}
          disabled={!datesData?.previous}
          onClick={() => setOffset(Math.max(0, offset - 100))}
        >
          ←
        </Button>
        <span className="text-sm text-text-secondary">
          {offset + 1}–{offset + (datesData?.results.length ?? 0)} / {datesData?.count ?? 0}
        </span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label={t('nextPeriods')}
          disabled={!datesData?.next}
          onClick={() => setOffset(offset + 100)}
        >
          →
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!datesData?.next}
          onClick={() => setOffset(Math.max(0, (datesData?.count ?? 0) - 100))}
        >
          {t('latestPeriods')}
        </Button>
      </nav>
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
        className={KPI_LIGHT_FIELD_CLASS}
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
