import * as React from 'react';

import { cn } from '@/shared/lib/utils';

import { buttonVariants } from './style';

import type { ButtonProps } from './type';

function Button({
  className,
  variant = 'default',
  size = 'default',
  type = 'submit',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
