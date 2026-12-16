import { useFormContext, useWatch } from 'react-hook-form';
import { useTranslations } from 'use-intl';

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

          <input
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
