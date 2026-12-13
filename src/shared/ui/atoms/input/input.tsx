import * as React from 'react';

import { cn } from '@/shared/lib/utils';

import { inputVariants } from './style';

import type { InputProps } from './type';

function Input({
  className,
  type,
  label,
  error,
  reserveErrorSpace = Boolean(label),
  endAdornment,
  id,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;
  const control = (
    <input
      id={inputId}
      type={type}
      data-slot="input"
      aria-invalid={error ? true : ariaInvalid}
      aria-describedby={
        error ? [ariaDescribedBy, errorId].filter(Boolean).join(' ') : ariaDescribedBy
      }
      className={cn(inputVariants(), endAdornment && 'pe-12', className)}
      {...props}
    />
  );

  if (!label && !error && !endAdornment && !reserveErrorSpace) return control;

  return (
    <div
      data-slot="input-field"
      className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)] gap-2 text-sm"
    >
      {label ? <label htmlFor={inputId}>{label}</label> : null}
      {endAdornment ? (
        <div data-slot="input-control" className="relative min-w-0">
          {control}
          {endAdornment}
        </div>
      ) : (
        control
      )}
      {error || reserveErrorSpace ? (
        <p
          id={errorId}
          role={error ? 'alert' : undefined}
          aria-hidden={error ? undefined : true}
          className="min-h-lh w-full min-w-0 text-start wrap-anywhere text-red-400"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}

export { Input };
