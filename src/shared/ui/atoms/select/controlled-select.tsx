import { useController, type Control, type FieldValues, type Path } from 'react-hook-form';

import { SelectField, type SelectFieldProps } from '@/shared/ui/atoms/select/select';

type ControlledSelectProps<T extends FieldValues> = Omit<
  SelectFieldProps,
  'value' | 'name' | 'onValueChange'
> & {
  control: Control<T>;
  name: Path<T>;
  onValueChange?: (value: string) => void;
};

export function ControlledSelect<T extends FieldValues>({
  control,
  name,
  onValueChange,
  ...props
}: ControlledSelectProps<T>) {
  const {
    field: { name: fieldName, ref, value: fieldValue, onBlur, onChange },
    fieldState: { invalid },
  } = useController({ control, name });

  return (
    <SelectField
      {...props}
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
