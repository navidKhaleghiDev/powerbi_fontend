import type * as Select from '@radix-ui/react-select';
import type { ComponentProps, ReactNode } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';

export type SelectOptionProps = ComponentProps<typeof Select.Item>;
export type SelectOptionGroupProps = { label: string; children: ReactNode };
export type SelectFieldProps = ComponentProps<typeof Select.Trigger> & {
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
  error?: ReactNode;
  reserveErrorSpace?: boolean;
};

export type ControlledSelectProps<T extends FieldValues> = Omit<
  SelectFieldProps,
  'value' | 'name' | 'onValueChange'
> & {
  control: Control<T>;
  name: Path<T>;
  onValueChange?: (value: string) => void;
};
