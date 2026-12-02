import { cn } from '@/shared/lib/utils';

import { typographyVariants } from './style';

import type { TypographyProps } from './type';

export const Typography = ({
  as: Component = 'p',
  variant,
  className,
  ...props
}: TypographyProps) => (
  <Component className={cn(typographyVariants({ variant }), className)} {...props} />
);
