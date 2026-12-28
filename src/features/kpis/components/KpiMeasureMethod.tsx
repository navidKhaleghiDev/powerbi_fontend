import { useTranslations } from 'use-intl';

import { KpiCustomMeasures } from './KpiCustomMeasures';
import { useKpiCreate } from '../context/useKpiCreate';

import type { KpiTable } from '../api/kpi-api';
import type { ReactNode } from 'react';

interface Props {
  columns: KpiTable['columns'];
  children: ReactNode;
  aggregationField?: ReactNode;
}

export function KpiMeasureMethod({ columns, children, aggregationField }: Props) {
  const { draft } = useKpiCreate();
  return (
    <section className="grid min-w-0 gap-4">
      <div
        id={`indicator-measure-method-${draft.measureMode}-panel`}
        role="tabpanel"
        aria-labelledby={`indicator-measure-method-${draft.measureMode}-tab`}
        tabIndex={0}
        className="min-w-0 outline-none focus-visible:ring-2 focus-visible:ring-border-brand"
      >
        {draft.measureMode === 'standard' ? (
          children
        ) : (
          <KpiCustomMeasures
            key={`${draft.sourceType}:${draft.sourceId}:${draft.tableName}`}
            columns={columns}
            aggregationField={aggregationField}
          />
        )}
      </div>
    </section>
  );
}

export function KpiMeasureTabs() {
  const t = useTranslations('customMeasures');
  const { draft, updateDraft } = useKpiCreate();
  return (
    <div
      role="tablist"
      aria-label={t('methodTitle')}
      className="flex gap-2 overflow-x-auto border-b border-border-subtle"
    >
      {(['standard', 'custom'] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          role="tab"
          id={`indicator-measure-method-${mode}-tab`}
          aria-selected={draft.measureMode === mode}
          aria-controls={`indicator-measure-method-${mode}-panel`}
          tabIndex={draft.measureMode === mode ? 0 : -1}
          onClick={() => updateDraft({ measureMode: mode })}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
              event.preventDefault();
              const next = mode === 'standard' ? 'custom' : 'standard';
              updateDraft({ measureMode: next });
              document.getElementById(`indicator-measure-method-${next}-tab`)?.focus();
            }
          }}
          className={`shrink-0 border-b-2 px-4 py-3 text-sm focus-visible:outline-2 focus-visible:outline-border-brand ${draft.measureMode === mode ? 'border-border-brand font-semibold text-icon-brand' : 'border-transparent text-text-tertiary hover:text-text-primary'}`}
        >
          {t(mode)}
        </button>
      ))}
    </div>
  );
}
