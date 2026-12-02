import type { typographyVariants } from './style';
import type { VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

export interface TypographyProps
  extends HTMLAttributes<HTMLElement>, VariantProps<typeof typographyVariants> {
  as?: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6' | 'p' | 'span';
}
