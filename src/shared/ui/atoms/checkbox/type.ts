import type * as CheckboxPrimitive from '@radix-ui/react-checkbox';
import type { ComponentProps } from 'react';
import type { Control, FieldValues, Path } from 'react-hook-form';

export type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root>;

export type ControlledCheckboxProps<T extends FieldValues> = Omit<
  CheckboxProps,
  'checked' | 'defaultChecked' | 'onCheckedChange' | 'name' | 'value'
> & {
  control: Control<T>;
  name: Path<T>;
};
