import { useWatch, type Control, type UseFormRegister } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { FinancialSelectField } from './FinancialSelectField';
import {
  financialAggregations,
  financialDisplays,
  financialGranularities,
  type FinancialColumn,
  type FinancialFormValues,
} from '../lib/financial-form';
import { isDateColumn, isNumericColumn } from '../lib/local-workbook';

import type { FinancialWidgetTemplate } from '../lib/financial-templates';

interface PropsType {
  templateId: string;
  widget: FinancialWidgetTemplate;
  index: number;
  control: Control<FinancialFormValues>;
  register: UseFormRegister<FinancialFormValues>;
  columns: FinancialColumn[];
}

export function FinancialWidgetMapping({
  templateId,
  widget,
  index,
  control,
  register,
  columns,
}: PropsType) {
  const enabled = useWatch({ control, name: `widgets.${index}.enabled` });
  const display = useWatch({ control, name: `widgets.${index}.type` });
  const aggregation = useWatch({ control, name: `widgets.${index}.aggregation` });
  const dimension = useWatch({ control, name: `widgets.${index}.dimension` });
  const t = useTranslations('financialDashboards');
  const title = t(`templates.${templateId}.widgets.${widget.id}`);
  const count = aggregation === 'count' || aggregation === 'uniqExact';
  const options = columns.map((column) => ({
    value: column.name,
    label: column.display_name?.trim() || column.name,
  }));
  const measures = columns
    .filter((column) => count || isNumericColumn(column.type.trim()))
    .map((column) => ({ value: column.name, label: column.display_name?.trim() || column.name }));
  const dateDimension = isDateColumn(
    columns.find((column) => column.name === dimension)?.type ?? '',
  );
  return (
    <article
      className={`min-w-0 rounded-lg border p-4 ${enabled ? 'border-border-default bg-surface-default' : 'border-border-subtle bg-surface-subtle'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3 text-sm font-medium text-text-primary">
          <input
            type="checkbox"
            {...register(`widgets.${index}.enabled`)}
            aria-label={t('widgetLabel', { name: title })}
            className="mt-1 size-4 shrink-0 accent-action-brand-default"
          />
          <span>{title}</span>
        </label>
        <span className="rounded-md bg-surface-muted px-2 py-1 text-xs text-text-tertiary">
          {t(`requirementLabels.${widget.requirement}`)}
        </span>
      </div>
      {enabled && (
        <div className="mt-4 grid gap-4">
          <p className="m-0 text-xs leading-6 text-text-tertiary">
            {t(`requirementHelp.${widget.requirement}`)}
          </p>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <FinancialSelectField
              control={control}
              name={`widgets.${index}.type`}
              label={t('chartType')}
              placeholder={t('chartType')}
              options={financialDisplays.map((type) => ({
                value: type,
                label: t(`types.${type}`),
              }))}
            />
            <FinancialSelectField
              control={control}
              name={`widgets.${index}.aggregation`}
              label={t('aggregation')}
              placeholder={t('chooseAggregation')}
              options={financialAggregations.map((value) => ({
                value,
                label: t(`aggregations.${value}`),
              }))}
            />
            <FinancialSelectField
              control={control}
              name={`widgets.${index}.measure`}
              label={t('measure')}
              placeholder={t('chooseMeasure')}
              options={measures}
            />
            {display !== 'number' && (
              <>
                <FinancialSelectField
                  control={control}
                  name={`widgets.${index}.dimension`}
                  label={t('dimension')}
                  placeholder={t('chooseDimension')}
                  options={options}
                />
                <FinancialSelectField
                  control={control}
                  name={`widgets.${index}.series`}
                  label={t('series')}
                  placeholder={t('noSeries')}
                  options={options.filter((option) => option.value !== dimension)}
                />
                {dateDimension && (
                  <FinancialSelectField
                    control={control}
                    name={`widgets.${index}.granularity`}
                    label={t('granularity')}
                    placeholder={t('granularity')}
                    options={financialGranularities.map((value) => ({
                      value,
                      label: t(`granularities.${value}`),
                    }))}
                  />
                )}
              </>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
