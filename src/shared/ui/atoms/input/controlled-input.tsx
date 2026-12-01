import { useController, type FieldValues } from 'react-hook-form';

import { Input } from '@/shared/ui/atoms/input/input';

import type { ControlledInputProps } from './type';

export function ControlledInput<T extends FieldValues>({
  control,
  name,
  error,
  ...props
}: ControlledInputProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const { ref, ...rest } = field;
  return (
    <Input
      reserveErrorSpace
      {...props}
      {...rest}
      ref={ref}
      value={field.value ?? ''}
      onChange={field.onChange}
      error={error ?? fieldState.error?.message}
    />
  );
}
