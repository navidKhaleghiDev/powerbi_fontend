import { useController, type FieldValues } from 'react-hook-form';

import { PasswordInput } from '@/shared/ui/atoms/password-input/password-input';

import type { ControlledPasswordInputProps } from './type';

export function ControlledPasswordInput<T extends FieldValues>({
  control,
  name,
  error,
  onValueChange,
  ...props
}: ControlledPasswordInputProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const { ref, ...rest } = field;
  return (
    <PasswordInput
      reserveErrorSpace
      {...props}
      {...rest}
      ref={ref}
      value={field.value ?? ''}
      onChange={(event) => {
        field.onChange(event);
        onValueChange?.();
      }}
      error={error ?? fieldState.error?.message}
    />
  );
}
