import { useController, type FieldValues } from 'react-hook-form';

import { Textarea } from '@/shared/ui/atoms/textarea/textarea';

import type { ControlledTextareaProps } from './type';

export function ControlledTextarea<T extends FieldValues>({
  control,
  name,
  ...props
}: ControlledTextareaProps<T>) {
  const { field, fieldState } = useController({ control, name });
  const { ref, ...rest } = field;
  return (
    <Textarea
      {...props}
      {...rest}
      ref={ref}
      value={field.value ?? ''}
      onChange={field.onChange}
      aria-invalid={Boolean(fieldState.error)}
    />
  );
}
