import type { ReactNode } from 'react';

interface FieldErrorProps {
  id?: string;
  children?: ReactNode;
  className?: string;
}

export function FieldError({ id, children, className }: FieldErrorProps) {
  return (
    <span
      id={id}
      role={children ? 'alert' : undefined}
      aria-hidden={children ? undefined : true}
      className={`sr-only ${className ?? ''}`}
    >
      {children}
    </span>
  );
}
