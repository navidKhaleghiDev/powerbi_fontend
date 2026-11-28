import { Search } from 'lucide-react';
import { useId, useState } from 'react';
import { useTranslations } from 'use-intl';

import {
  demoDimensions,
  demoMeasures,
  supportsDemoDimension,
} from '@/features/dashboards/lib/sales-demo';
import { DashboardPane } from '@/features/dashboards/molecules/DashboardPane';
import { Input } from '@/shared/ui/atoms/input/input';
import { Radio, RadioGroup } from '@/shared/ui/atoms/radio/radio';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import type { DashboardWidget } from '@/features/dashboards/lib/dashboard';
import type { Query } from '@cubejs-client/core';

interface Props {
  widgets: DashboardWidget[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onQueryChange: (query: Query) => void;
  onCreateMeasure: (measure: string) => void;
}
export const DashboardDataPane = ({
  widgets,
  selectedId,
  onSelect,
  onQueryChange,
  onCreateMeasure,
}: Props) => {
  const t = useTranslations('salesDemo');
  const d = useTranslations('dashboard');
  const id = useId();
  const [search, setSearch] = useState('');
  const selected = widgets.find((widget) => widget.id === selectedId);
  const measure = selected?.query?.measures?.[0] ?? '';
  const dimension = selected?.query?.dimensions?.[0] ?? '';
  const visible = (key: string) =>
    `${key} ${t(`fields.${key}`)}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  return (
    <DashboardPane className="bi-data-pane" title={t('data')}>
      <label className="bi-data-target">
        {d('selectedWidget')}
        <SelectField
          value={selectedId ?? ''}
          disabled={!widgets.length}
          onValueChange={(selectedValue) => onSelect(selectedValue)}
        >
          <SelectOption value="" disabled>
            {d('noSelectedWidget')}
          </SelectOption>
          {widgets.map((widget) => (
            <SelectOption key={widget.id} value={widget.id}>
              {widget.title}
            </SelectOption>
          ))}
        </SelectField>
      </label>
      <p className="bi-data-selection-hint">
        {d(selected ? 'fieldChangesHint' : 'createFromMeasureHint')}
      </p>
      <label className="bi-data-search">
        <Search size={14} aria-hidden="true" />
        <Input
          type="search"
          aria-label={t('search')}
          placeholder={t('search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <div className="bi-data-tree">
        <details open>
          <summary>{t('measures')}</summary>
          <RadioGroup
            aria-label={t('measure')}
            name={`${id}-measure`}
            value={measure ?? ''}
            onValueChange={(value) => {
              const key = demoMeasures.find((item) => item === value);
              if (!key) return;
              if (!selected) {
                onCreateMeasure(key);
                return;
              }
              onQueryChange({
                ...selected.query,
                measures: [key],
                dimensions: dimension && supportsDemoDimension(key, dimension) ? [dimension] : [],
              });
            }}
          >
            {demoMeasures.filter(visible).map((key) => (
              <label key={key} className="bi-data-field">
                <Radio value={key} />
                <span>{t(`fields.${key}`)}</span>
              </label>
            ))}
          </RadioGroup>
        </details>
        <details open>
          <summary>{t('dimensions')}</summary>
          <RadioGroup
            aria-label={t('groupBy')}
            name={`${id}-dimension`}
            value={dimension ?? ''}
            disabled={!measure}
            onValueChange={(value) => {
              if (!measure) return;
              const key = demoDimensions.find((item) => item === value);
              onQueryChange({
                ...selected?.query,
                measures: [measure],
                dimensions: key ? [key] : [],
              });
            }}
          >
            <label className="bi-data-field">
              <Radio value="" />
              <span>{t('total')}</span>
            </label>
            {demoDimensions.filter(visible).map((key) => (
              <label
                key={key}
                className="bi-data-field"
                title={
                  measure && !supportsDemoDimension(measure, key)
                    ? d('unsupportedDimension')
                    : undefined
                }
              >
                <Radio value={key} disabled={!!measure && !supportsDemoDimension(measure, key)} />
                <span>{t(`fields.${key}`)}</span>
              </label>
            ))}
          </RadioGroup>
        </details>
        {search.trim() && ![...demoMeasures, ...demoDimensions].some(visible) && (
          <p role="status">{d('noMatchingData')}</p>
        )}
      </div>
      <p className="bi-data-status">{t('dataNote')}</p>
    </DashboardPane>
  );
};
