import { useController, type FieldValues } from 'react-hook-form';

import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';

import type { ControlledCheckboxProps } from './type';

export function ControlledCheckbox<T extends FieldValues>({
  control,
  name,
  ...props
}: ControlledCheckboxProps<T>) {
  const {
    field: { name: fieldName, ref, value: fieldValue, onBlur, onChange },
    fieldState: { invalid },
  } = useController({ control, name });
  return (
    <Checkbox
      {...props}
      name={fieldName}
      ref={ref}
      onBlur={onBlur}
      checked={Boolean(fieldValue)}
      onCheckedChange={(value) => onChange(value === true)}
      aria-invalid={invalid}
    />
  );
}
