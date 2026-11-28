import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';

import type { ComponentProps } from 'react';

type ControlledCheckboxProps<T extends FieldValues> = Omit<
  ComponentProps<typeof Checkbox>,
  'checked' | 'defaultChecked' | 'onCheckedChange' | 'name' | 'value'
> & {
  control: Control<T>;
  name: Path<T>;
};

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
