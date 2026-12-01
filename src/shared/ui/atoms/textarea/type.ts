import type { ComponentProps } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';

export type TextareaProps = ComponentProps<'textarea'>;

export type ControlledTextareaProps<T extends FieldValues> = Omit<
  TextareaProps,
  'defaultValue' | 'onChange' | 'name' | 'value'
> & {
  control: Control<T>;
  name: Path<T>;
};
