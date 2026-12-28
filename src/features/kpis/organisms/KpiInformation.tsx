import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';
import { Textarea } from '@/shared/ui/atoms/textarea/textarea';

import type { KpiCreateDraft } from '../lib/kpi-create-types';
import type { CreateKpiFormValues } from '../lib/types';

const FIELD_CLASS_NAME =
  'h-10 w-full rounded-md border border-border-default bg-surface-default px-3 text-sm text-text-primary outline-none focus:border-border-brand focus:ring-1 focus:ring-border-brand';

export function KpiInformationStep() {
  const t = useTranslations('createKpi.information');

  const { register, control } = useFormContext<CreateKpiFormValues>();

  const displayUnit = useWatch({
    control,
    name: 'information.displayUnit',
  });

  return (
    <section className="flex flex-col gap-6">
      <header className="space-y-2">
        <h2 className="text-lg font-semibold text-text-primary">{t('title')}</h2>

        <p className="text-sm text-text-secondary">{t('subtitle')}</p>
      </header>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium text-text-secondary">{t('name')}</span>

          <Input
            {...register('information.name')}
            type="text"
            placeholder={t('namePlaceholder')}
            className={FIELD_CLASS_NAME}
          />
        </label>

        <label className="flex min-w-0 flex-col gap-2">
          <span className="text-sm font-medium text-text-secondary">{t('displayUnit')}</span>

          <select {...register('information.displayUnit')} className={FIELD_CLASS_NAME}>
            <option value="currency">{t('units.currency')}</option>

            <option value="number">{t('units.number')}</option>

            <option value="percentage">{t('units.percentage')}</option>
          </select>
        </label>

        {displayUnit === 'currency' && (
          <label className="flex min-w-0 flex-col gap-2">
            <span className="text-sm font-medium text-text-secondary">{t('currency')}</span>

            <select {...register('information.currency')} className={FIELD_CLASS_NAME}>
              <option value="IRR">{t('currencies.IRR')}</option>

              <option value="USD">{t('currencies.USD')}</option>

              <option value="EUR">{t('currencies.EUR')}</option>
            </select>
          </label>
        )}
      </div>

      <label className="flex flex-col gap-2">
        <span className="text-sm font-medium text-text-secondary">{t('description')}</span>

        <textarea
          {...register('information.description')}
          rows={4}
          placeholder={t('descriptionPlaceholder')}
          className="min-h-28 w-full resize-y rounded-md border border-border-default bg-surface-default p-3 text-sm text-text-primary outline-none focus:border-border-brand focus:ring-1 focus:ring-border-brand"
        />
      </label>
    </section>
  );
}

export function KpiIndicatorNameField() {
  const t = useTranslations('kpiCreate');
  const {
    register,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();

  return (
    <div className="grid gap-2">
      <Input
        id="indicator-name"
        className="h-9 rounded-md border-border-default bg-surface-default px-3 text-text-primary shadow-xs placeholder:text-text-tertiary focus-visible:border-border-brand focus-visible:ring-border-brand/20"
        label={t('indicatorName')}
        required
        aria-invalid={Boolean(errors.name)}
        aria-describedby={errors.name ? 'indicator-name-error' : undefined}
        maxLength={100}
        placeholder={t('namePlaceholder')}
        {...register('name')}
      />
      <FieldError id="indicator-name-error">{errors.name?.message}</FieldError>
    </div>
  );
}

export function KpiIndicatorDescriptionField() {
  const t = useTranslations('kpiCreate');
  const { register } = useFormContext<KpiCreateDraft>();

  return (
    <label className="flex flex-col gap-2" htmlFor="indicator-description">
      <span>{t('indicatorDescription')}</span>
      <Textarea
        id="indicator-description"
        rows={4}
        placeholder={t('descriptionPlaceholder')}
        {...register('description')}
        className={`min-h-28 resize-y ${KPI_LIGHT_FIELD_CLASS}`}
      />
    </label>
  );
}
