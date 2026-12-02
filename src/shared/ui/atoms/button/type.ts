import type { buttonVariants } from './style';
import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

export type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants>;
export type IconButtonProps = Omit<ButtonProps, 'size' | 'aria-label'> & {
  size?: 'icon' | 'icon-xs' | 'icon-sm' | 'icon-lg';
  'aria-label': string;
};
