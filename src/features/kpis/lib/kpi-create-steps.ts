import type { KpiCreateDraft } from './kpi-create-types';

export function getKpiSourceFields(draft: KpiCreateDraft): (keyof KpiCreateDraft)[] {
  const fields: (keyof KpiCreateDraft)[] = [
    'sourceType',
    draft.sourceType === 'semantic' ? 'sourceId' : 'tableName',
    'measureMode',
  ];

  if (draft.measureMode === 'custom') {
    fields.push('customMeasureId');
  } else {
    fields.push('measure');
    if (draft.aggregation === 'sum') fields.push('measureOperator', 'otherField');
  }

  return fields;
}
