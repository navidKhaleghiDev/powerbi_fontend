import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Database } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useForm, useWatch, type Control, type UseFormSetValue } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import { FinancialDashboardPreview } from './FinancialDashboardPreview';
import { FinancialSelectField } from './FinancialSelectField';
import { FinancialWidgetMapping } from './FinancialWidgetMapping';
import { useGetFinancialColumns } from '../api/financial-dashboard-api';
import { semanticFieldName, useGetSemanticModels } from '../api/saved-semantic-models';
import {
  buildFinancialDraft,
  createFinancialFormSchema,
  financialFormDefaults,
  type FinancialColumn,
  type FinancialDraft,
  type FinancialFormValues,
} from '../lib/financial-form';
import { isDateColumn, isNumericColumn } from '../lib/local-workbook';

import type { FinancialDashboardTemplate } from '../lib/financial-templates';

interface SelectionProps {
  control: Control<FinancialFormValues>;
  setValue: UseFormSetValue<FinancialFormValues>;
  count: number;
}

function FinancialWidgetSelection({ control, setValue, count }: SelectionProps) {
  const selected = useWatch({
    control,
    name: 'widgets',
    compute: (widgets) => widgets.filter((widget) => widget.enabled).length,
  });
  const t = useTranslations('financialDashboards');
  function selectAll(enabled: boolean) {
    for (let index = 0; index < count; index += 1)
      setValue(`widgets.${index}.enabled`, enabled, { shouldDirty: true });
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="m-0 text-lg font-semibold">{t('widgets')}</h2>
        <p className="m-0 text-xs text-text-tertiary" role="status">
          {t('selectedCount', { count: selected })}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => selectAll(true)}>
          {t('selectAll')}
        </Button>
        <Button type="button" variant="ghost" onClick={() => selectAll(false)}>
          {t('clearAll')}
        </Button>
      </div>
    </div>
  );
}

interface FormProps {
  template: FinancialDashboardTemplate;
  sourceId: string;
  columns: FinancialColumn[];
  initialValues: FinancialFormValues | null;
  onPreview: (draft: FinancialDraft, values: FinancialFormValues) => void;
}

function FinancialSetupForm({ template, sourceId, columns, initialValues, onPreview }: FormProps) {
  const t = useTranslations('financialDashboards');
  const schema = useMemo(() => createFinancialFormSchema(template, columns), [template, columns]);
  const {
    control,
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FinancialFormValues>({
    defaultValues: initialValues ?? {
      ...financialFormDefaults(template, t(`templates.${template.id}.title`)),
      sourceId,
    },
    resolver: zodResolver(schema),
  });
  const options = columns.map((column) => ({
    value: column.name,
    label: column.display_name?.trim() || column.name,
  }));

  function preview(values: FinancialFormValues) {
    onPreview(
      buildFinancialDraft(values, template, columns, {
        description: t(`templates.${template.id}.title`),
        widget: (id) => t(`templates.${template.id}.widgets.${id}`),
        dateFilter: t('dateFilter'),
        organizationFilter: t('organizationFilter'),
      }),
      values,
    );
  }

  return (
    <form onSubmit={handleSubmit(preview)} className="grid min-w-0 gap-6" noValidate>
      <section className="grid min-w-0 gap-5 rounded-lg border border-border-subtle bg-surface-default p-5">
        <label className="grid max-w-xl gap-1.5 text-sm text-text-secondary">
          <span>{t('name')}</span>
          <Input
            {...register('title')}
            className="border-border-default! bg-surface-default! text-text-primary!"
            maxLength={100}
            placeholder={t('namePlaceholder')}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'financial-title-error' : undefined}
          />
          {errors.title && (
            <span id="financial-title-error" role="alert" className="text-xs text-text-danger">
              {t('validation.title')}
            </span>
          )}
        </label>
        <div className="grid gap-3 border-t border-border-subtle pt-5">
          <h2 className="m-0 text-sm font-semibold">{t('filters')}</h2>
          <p className="m-0 text-xs leading-6 text-text-tertiary">{t('filterHelp')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <FinancialSelectField
              control={control}
              name="dateColumn"
              label={t('dateFilter')}
              placeholder={t('noFilter')}
              options={columns
                .filter((column) => isDateColumn(column.type))
                .map((column) => ({
                  value: column.name,
                  label: column.display_name?.trim() || column.name,
                }))}
            />
            <FinancialSelectField
              control={control}
              name="organizationColumn"
              label={t('organizationFilter')}
              placeholder={t('noFilter')}
              options={options}
            />
          </div>
        </div>
      </section>
      <FinancialWidgetSelection
        control={control}
        setValue={setValue}
        count={template.widgets.length}
      />
      {Object.keys(errors).length > 0 && (
        <p role="alert" className="m-0 text-sm text-text-danger">
          {t(
            errors.widgets?.root?.message === 'widgets'
              ? 'validation.widgets'
              : 'validation.mapping',
          )}
        </p>
      )}
      <div className="grid gap-3">
        {template.widgets.map((widget, index) => (
          <FinancialWidgetMapping
            key={widget.id}
            templateId={template.id}
            widget={widget}
            index={index}
            control={control}
            register={register}
            columns={columns}
          />
        ))}
      </div>
      <footer className="sticky bottom-0 flex justify-end border-t border-border-subtle bg-surface-default p-4">
        <Button type="submit" size="lg" disabled={isSubmitting || !columns.length}>
          {t('preview')}
        </Button>
      </footer>
    </form>
  );
}

interface PropsType {
  template: FinancialDashboardTemplate;
}

export function FinancialDashboardSetup({ template }: PropsType) {
  const [sourceId, setSourceId] = useState('');
  const [draft, setDraft] = useState<FinancialDraft | null>(null);
  const [setupValues, setSetupValues] = useState<FinancialFormValues | null>(null);
  const locale = useLocale();
  const t = useTranslations('financialDashboards');
  const sources = useGetSemanticModels(true);
  const tables = useGetFinancialColumns(sourceId);
  const columns = useMemo(
    () =>
      (tables.data ?? []).flatMap((table, index) =>
        table.columns.map((column) => ({
          ...column,
          name: semanticFieldName(column.name, index),
          display_name: t('fieldLabel', {
            table: table.display_name?.trim() || table.name,
            column: column.display_name?.trim() || column.name,
          }),
        })),
      ),
    [tables.data, t],
  );

  if (draft) return <FinancialDashboardPreview draft={draft} onEdit={() => setDraft(null)} />;

  return (
    <div className="grid min-w-0 gap-6">
      <header className="grid gap-3">
        <Link
          to="/$locale/reports/financial"
          params={{ locale }}
          search={{}}
          className="flex w-fit items-center gap-2 text-sm text-text-link"
        >
          <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
          {t('back')}
        </Link>
        <h1 className="m-0 text-2xl font-semibold">{t(`templates.${template.id}.title`)}</h1>
        <p className="m-0 text-sm leading-7 text-text-secondary">
          <strong>{t('requirements')}: </strong>
          {t(`templates.${template.id}.source`)}
        </p>
      </header>
      <section className="grid gap-4 rounded-lg border border-border-subtle bg-surface-default p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Database className="size-4 text-icon-brand" aria-hidden />
          {t('source')}
        </div>
        <p className="m-0 text-xs leading-6 text-text-tertiary">{t('sourceHelp')}</p>
        {sources.isPending ? (
          <LoadingSkeleton isPending count={1} />
        ) : sources.isError ? (
          <div role="alert" className="grid gap-3 text-sm text-text-danger">
            <p className="m-0">{sources.error.message}</p>
            <Button type="button" variant="outline" onClick={() => void sources.refetch()}>
              {t('retry')}
            </Button>
          </div>
        ) : !sources.data?.length ? (
          <div className="grid gap-3 text-sm text-text-secondary">
            <p className="m-0">{t('noSources')}</p>
            <Link
              className="w-fit text-text-link underline"
              to="/$locale/datasource/semantic-layer"
              params={{ locale }}
            >
              {t('createSource')}
            </Link>
          </div>
        ) : (
          <label className="grid max-w-xl gap-1.5 text-sm text-text-secondary">
            <span>{t('source')}</span>
            <SelectField
              value={sourceId}
              onValueChange={(value) => {
                setSetupValues(null);
                setSourceId(value);
              }}
              aria-label={t('source')}
              className="h-10 w-full border-border-default bg-surface-default text-text-primary"
            >
              <SelectOption value="">{t('chooseSource')}</SelectOption>
              {sources.data.map((source) => (
                <SelectOption key={source.id} value={String(source.id)}>
                  {source.title}
                </SelectOption>
              ))}
            </SelectField>
          </label>
        )}
        {sourceId && tables.isPending && <LoadingSkeleton isPending count={1} />}
        {sourceId && tables.isError && (
          <div role="alert" className="grid gap-3 text-sm text-text-danger">
            <p className="m-0">
              {t('columnsError')} {tables.error.message}
            </p>
            <Button type="button" variant="outline" onClick={() => void tables.refetch()}>
              {t('retry')}
            </Button>
          </div>
        )}
        {sourceId && tables.isSuccess && columns.length === 0 && (
          <p role="status" className="m-0 text-sm text-text-secondary">
            {t('noColumns')}
          </p>
        )}
        {sourceId &&
          columns.length > 0 &&
          !columns.some((column) => isNumericColumn(column.type)) && (
            <p role="status" className="m-0 text-sm text-text-secondary">
              {t('noNumericFields')}
            </p>
          )}
      </section>
      <aside className="grid gap-2 rounded-lg border border-border-info bg-surface-info-subtle p-4 text-xs leading-6 text-text-secondary">
        <p className="m-0">{t('dataNote')}</p>
        <p className="m-0">{t('advancedNote')}</p>
      </aside>
      {(!sourceId || !tables.isSuccess || columns.length === 0) && (
        <section className="grid gap-4" aria-label={t('widgets')}>
          <h2 className="m-0 text-lg font-semibold">{t('widgets')}</h2>
          <p className="m-0 text-sm text-text-tertiary">{t('connectWidgets')}</p>
          <div className="grid gap-3 md:grid-cols-2">
            {template.widgets.map((widget) => (
              <article
                key={widget.id}
                className="grid content-start gap-3 rounded-lg border border-border-subtle bg-surface-default p-4"
              >
                <h3 className="m-0 text-sm font-medium">
                  {t(`templates.${template.id}.widgets.${widget.id}`)}
                </h3>
                <div className="flex flex-wrap gap-2 text-xs text-text-tertiary">
                  <span className="rounded bg-surface-muted px-2 py-1">
                    {t(`types.${widget.type}`)}
                  </span>
                  <span className="rounded bg-surface-muted px-2 py-1">
                    {t(`requirementLabels.${widget.requirement}`)}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      {sourceId && tables.isSuccess && columns.length > 0 && (
        <FinancialSetupForm
          key={sourceId}
          template={template}
          sourceId={sourceId}
          columns={columns}
          initialValues={setupValues}
          onPreview={(nextDraft, values) => {
            setSetupValues(values);
            setDraft(nextDraft);
          }}
        />
      )}
    </div>
  );
}
