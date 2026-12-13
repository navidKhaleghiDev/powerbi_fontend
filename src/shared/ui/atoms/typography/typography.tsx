import { cn } from '@/shared/lib/utils';

import { typographyVariants } from './style';

import type { TypographyProps } from './type';

export function Typography({ as: Component = 'p', variant, className, ...props }: TypographyProps) {
  return <Component className={cn(typographyVariants({ variant }), className)} {...props} />;
}
