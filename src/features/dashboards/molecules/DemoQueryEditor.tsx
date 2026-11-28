import { useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  demoDimensions,
  demoMeasures,
  supportsDemoDimension,
} from '@/features/dashboards/lib/sales-demo';
import { Button } from '@/shared/ui/atoms/button/button';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import type { Query } from '@cubejs-client/core';

export const DemoQueryEditor = ({
  initialQuery,
  onApply,
}: {
  initialQuery: Query | null;
  onApply: (query: Query) => void;
}) => {
  const t = useTranslations('salesDemo');
  const [measure, setMeasure] = useState(initialQuery?.measures?.[0] ?? 'income');
  const [dimension, setDimension] = useState(initialQuery?.dimensions?.[0] ?? '');
  return (
    <div className="space-y-4">
      <div className="bi-editor-settings">
        <label>
          {t('measure')}
          <SelectField
            value={measure}
            onValueChange={(selectedValue) => {
              setMeasure(selectedValue);
              setDimension('');
            }}
          >
            {demoMeasures.map((key) => (
              <SelectOption key={key} value={key}>
                {t(`fields.${key}`)}
              </SelectOption>
            ))}
          </SelectField>
        </label>
        <label>
          {t('groupBy')}
          <SelectField
            value={dimension}
            onValueChange={(selectedValue) => setDimension(selectedValue)}
          >
            <SelectOption value="">{t('total')}</SelectOption>
            {demoDimensions
              .filter((key) => supportsDemoDimension(measure, key))
              .map((key) => (
                <SelectOption key={key} value={key}>
                  {t(`fields.${key}`)}
                </SelectOption>
              ))}
          </SelectField>
        </label>
      </div>
      <p>{t('recognitionNote')}</p>
      <Button
        onClick={() =>
          onApply({ measures: [measure], ...(dimension ? { dimensions: [dimension] } : {}) })
        }
      >
        {t('apply')}
      </Button>
    </div>
  );
};
