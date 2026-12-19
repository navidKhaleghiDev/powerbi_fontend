import { useController } from 'react-hook-form';

import { KpiCombobox, type KpiComboboxProps } from '@/features/kpis/molecules/KpiCombobox';

import type { KpiCreateDraft } from '../lib/kpi-create-types';

type SelectName =
  | 'sourceType'
  | 'sourceId'
  | 'tableName'
  | 'measure'
  | 'measureOperator'
  | 'otherField'
  | 'aggregation'
  | 'dimension'
  | 'granularity'
  | 'period'
  | 'comparison';

interface KpiDraftSelectProps extends Omit<KpiComboboxProps, 'name' | 'value' | 'onValueChange'> {
  name: SelectName;
  onValueChange?: (value: string) => void;
}

export function KpiDraftSelect({ name, onValueChange, ...props }: KpiDraftSelectProps) {
  const { field, fieldState } = useController<KpiCreateDraft, SelectName>({ name });

  return (
    <KpiCombobox
      {...props}
      name={name}
      inputRef={field.ref}
      value={field.value}
      onBlur={field.onBlur}
      aria-invalid={fieldState.invalid}
      onValueChange={(value) => {
        field.onChange(value);
        onValueChange?.(value);
      }}
    />
  );
}
