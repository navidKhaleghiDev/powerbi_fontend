import type { InputProps } from '@/shared/ui/atoms/input/type';
import type { Control, FieldValues, Path } from 'react-hook-form';

export type PasswordInputProps = Omit<InputProps, 'type' | 'endAdornment'> & {
  showPasswordLabel: string;
  hidePasswordLabel: string;
};

export type ControlledPasswordInputProps<T extends FieldValues> = Omit<
  PasswordInputProps,
  'defaultValue' | 'onChange' | 'name' | 'value'
> & {
  control: Control<T>;
  name: Path<T>;
  onValueChange?: () => void;
};
