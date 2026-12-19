import { useController, type FieldValues } from 'react-hook-form';

import { SelectField } from '@/shared/ui/atoms/select/select';

import type { ControlledSelectProps } from './type';

export function ControlledSelect<T extends FieldValues>({
  control,
  name,
  onValueChange,
  ...props
}: ControlledSelectProps<T>) {
  const {
    field: { name: fieldName, ref, value: fieldValue, onBlur, onChange },
    fieldState: { invalid, error },
  } = useController({ control, name });

  return (
    <SelectField
      {...props}
      error={props.error ?? error?.message}
      name={fieldName}
      ref={ref}
      value={fieldValue ?? ''}
      onBlur={onBlur}
      onValueChange={(value) => {
        onChange(value);
        onValueChange?.(value);
      }}
      aria-invalid={invalid}
    />
  );
}
