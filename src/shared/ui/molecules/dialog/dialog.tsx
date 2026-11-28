import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/atoms/button/button';

export const DialogTitle = DialogPrimitive.Title;

export interface DialogProps {
  open: boolean;
  className?: string;
  describedBy?: string;
  onClose: () => void;
  onAfterClose?: () => void;
  children: ReactNode;
}

export function Dialog({
  open,
  className,
  describedBy,
  onClose,
  onAfterClose,
  children,
}: DialogProps) {
  const returnFocus = useRef<HTMLElement | null>(null);
  const locale = useLocale();

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="app-dialog-overlay" data-slot="dialog-overlay" />
        <DialogPrimitive.Content
          className={cn('app-dialog', className)}
          data-slot="dialog-content"
          aria-describedby={describedBy}
          onOpenAutoFocus={() => {
            const active = document.activeElement;
            returnFocus.current = active instanceof HTMLElement ? active : null;
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            returnFocus.current?.focus();
            onAfterClose?.();
          }}
        >
          {children}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="app-dialog-close"
            aria-label={locale === 'fa' ? 'بستن' : 'Close'}
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </Button>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
