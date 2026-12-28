import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { isNumericColumn } from '@/features/dashboards/lib/local-workbook';
import { KpiCombobox } from '@/features/kpis/molecules/KpiCombobox';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { ControlledInput } from '@/shared/ui/atoms/input/controlled-input';
import { SelectOption } from '@/shared/ui/atoms/select/select';
import { ControlledTextarea } from '@/shared/ui/atoms/textarea/controlled-textarea';
import { Textarea } from '@/shared/ui/atoms/textarea/textarea';

import {
  usePostCustomMeasure,
  type CustomMeasure,
  type CustomMeasureSource,
} from '../api/custom-measure-api';
import { customMeasureSchema, type CustomMeasureFormValues } from '../lib/custom-measure-schema';

import type { KpiTable } from '../api/kpi-api';

interface Props {
  source: CustomMeasureSource;
  columns: KpiTable['columns'];
  onCreated: (measure: CustomMeasure) => void;
  onCancel: () => void;
  onSavingChange: (saving: boolean) => void;
}

export function KpiCustomMeasureForm({
  source,
  columns,
  onCreated,
  onCancel,
  onSavingChange,
}: Props) {
  const t = useTranslations('customMeasures');
  const actions = useTranslations('kpiCreate');
  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<CustomMeasureFormValues>({
    resolver: zodResolver(customMeasureSchema(t('required'))),
    defaultValues: { title: '', expression: '', description: '' },
    mode: 'onChange',
  });
  const create = usePostCustomMeasure();
  const expressionRef = useRef<HTMLTextAreaElement | null>(null);
  const expressionRegistration = register('expression');
  const expression = useWatch({ control, name: 'expression' });
  const [cursor, setCursor] = useState(0);
  const token = expression.slice(0, cursor).match(/[\p{L}\p{N}_.]+$/u)?.[0] ?? '';
  const numericColumns = columns.filter((column) => isNumericColumn(column.type.trim()));
  const matchingColumns = numericColumns.filter((column) =>
    `${column.name} ${column.display_name ?? ''}`
      .toLocaleLowerCase()
      .includes(token.toLocaleLowerCase()),
  );

  function insertExpression(value: string, replaceToken = false) {
    const input = expressionRef.current;
    const expression = getValues('expression');
    const start = input?.selectionStart ?? expression.length;
    const tokenStart =
      replaceToken && input?.selectionStart === input?.selectionEnd
        ? start - (expression.slice(0, start).match(/[\p{L}\p{N}_.]+$/u)?.[0].length ?? 0)
        : start;
    const end = input?.selectionEnd ?? start;
    setValue('expression', expression.slice(0, tokenStart) + value + expression.slice(end), {
      shouldValidate: true,
      shouldDirty: true,
    });
    requestAnimationFrame(() => {
      input?.focus();
      input?.setSelectionRange(tokenStart + value.length, tokenStart + value.length);
      setCursor(tokenStart + value.length);
    });
  }
  return (
    <div className="grid gap-4">
      <fieldset disabled={create.isPending} className="grid min-w-0 gap-4">
        <div className="grid gap-2">
          <ControlledInput
            control={control}
            name="title"
            label={t('title')}
            className="h-9 rounded-md border-border-default bg-surface-default text-text-primary placeholder:text-text-tertiary focus-visible:border-border-brand focus-visible:ring-border-brand/20"
            id="custom-measure-title"
            autoFocus
          />
        </div>
        <div className="grid min-w-0 gap-4 rounded-lg border border-border-default bg-surface-subtle p-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 content-start gap-3">
            <label
              htmlFor="custom-measure-expression"
              className="text-sm font-medium text-text-secondary"
            >
              {t('expression')}
            </label>
            <Textarea
              id="custom-measure-expression"
              {...expressionRegistration}
              ref={(element) => {
                expressionRegistration.ref(element);
                expressionRef.current = element;
              }}
              placeholder={t('expressionPlaceholder')}
              dir="ltr"
              rows={3}
              className="font-mono"
              aria-invalid={!!errors.expression}
              aria-describedby="custom-measure-expression-error"
              onSelect={(event) => setCursor(event.currentTarget.selectionStart)}
              onChange={(event) => {
                void expressionRegistration.onChange(event);
                setCursor(event.currentTarget.selectionStart);
              }}
            />
            <div
              dir="ltr"
              className="grid grid-cols-4 gap-2"
              role="group"
              aria-label={t('operators')}
            >
              {(
                [
                  ['+', 'add'],
                  ['-', 'subtract'],
                  ['*', 'multiply'],
                  ['/', 'divide'],
                ] as const
              ).map(([symbol, label]) => (
                <Button
                  key={symbol}
                  type="button"
                  variant="outline"
                  aria-label={t(label)}
                  onClick={() => insertExpression(` ${symbol} `)}
                  className="min-h-10 rounded-md border border-border-default bg-surface-default font-medium text-text-primary hover:border-border-brand hover:text-icon-brand focus-visible:outline-2 focus-visible:outline-border-brand"
                >
                  {symbol}
                </Button>
              ))}
            </div>
            <div
              dir="ltr"
              className="grid grid-cols-2 gap-2"
              role="group"
              aria-label={t('parentheses')}
            >
              {(
                [
                  ['(', 'openParenthesis'],
                  [')', 'closeParenthesis'],
                ] as const
              ).map(([symbol, label]) => (
                <Button
                  key={symbol}
                  type="button"
                  variant="outline"
                  aria-label={t(label)}
                  onClick={() => insertExpression(symbol)}
                  className="min-h-10 border-border-default bg-surface-default font-medium text-text-primary hover:border-border-brand hover:text-icon-brand"
                >
                  {symbol}
                </Button>
              ))}
            </div>
            <FieldError
              className="not-sr-only text-xs text-text-danger"
              id="custom-measure-expression-error"
            >
              {errors.expression?.message}
            </FieldError>
          </div>
          <div className="grid min-w-0 content-start gap-3">
            <label
              htmlFor="custom-measure-field"
              className="text-xs font-medium text-text-secondary"
            >
              {t('availableFields')}
            </label>
            <KpiCombobox
              id="custom-measure-field"
              value=""
              onValueChange={(value) => insertExpression(value, true)}
              disabled={create.isPending || numericColumns.length === 0}
              emptyLabel={t(numericColumns.length === 0 ? 'noNumericFields' : 'noMatchingFields')}
            >
              <SelectOption value="">{t('availableFields')}</SelectOption>
              {matchingColumns.map((column) => (
                <SelectOption key={column.name} value={column.name}>
                  {column.display_name ? `${column.display_name} (${column.name})` : column.name}
                </SelectOption>
              ))}
            </KpiCombobox>
            {numericColumns.length === 0 && (
              <p role="status" className="text-sm text-text-tertiary">
                {t('noNumericFields')}
              </p>
            )}
          </div>
        </div>
        <div className="grid gap-2">
          <label
            htmlFor="custom-measure-description"
            className="text-sm font-medium text-text-secondary"
          >
            {t('description')}
          </label>
          <ControlledTextarea
            control={control}
            name="description"
            id="custom-measure-description"
            rows={3}
          />
        </div>
      </fieldset>
      {create.isError && (
        <p role="alert" className="text-sm text-text-danger">
          {create.error.message || t('createError')}
        </p>
      )}
      <div dir="ltr" className="flex flex-wrap gap-3">
        <Button
          type="button"
          disabled={create.isPending}
          className="w-fit"
          onClick={() => {
            if (create.isPending) return;
            void handleSubmit((values) => {
              onSavingChange(true);
              create.mutate(
                { ...source, ...values },
                {
                  onSettled: () => onSavingChange(false),
                  onSuccess: (measure) => {
                    toast.success(t('created'));
                    onCreated(measure);
                  },
                },
              );
            })();
          }}
        >
          {t(create.isPending ? 'saving' : 'saveAndUse')}
        </Button>
        <Button type="button" variant="secondary" disabled={create.isPending} onClick={onCancel}>
          {actions('cancel')}
        </Button>
      </div>
    </div>
  );
}
