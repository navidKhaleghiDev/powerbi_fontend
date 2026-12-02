import type * as React from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';

export type InputProps = React.ComponentProps<'input'> & {
  label?: React.ReactNode;
  error?: React.ReactNode;
  reserveErrorSpace?: boolean;
  endAdornment?: React.ReactNode;
};

export type ControlledInputProps<T extends FieldValues> = Omit<
  InputProps,
  'defaultValue' | 'onChange' | 'name' | 'value'
> & {
  control: Control<T>;
  name: Path<T>;
};
