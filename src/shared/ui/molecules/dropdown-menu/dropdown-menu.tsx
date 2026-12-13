import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { MoreVertical } from 'lucide-react';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/atoms/button/button';

import type { ComponentProps, ReactNode } from 'react';

export function ActionMenu({ label, children }: { label: string; children: ReactNode }) {
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  return (
    <DropdownMenu.Root modal={false} dir={dir}>
      <DropdownMenu.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="bi-widget-menu-trigger"
          aria-label={label}
          title={label}
        >
          <MoreVertical aria-hidden />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          data-slot="dropdown-menu-content"
          className="z-[150] min-w-40 rounded-md border border-zinc-700 bg-zinc-900 p-1 text-zinc-100 shadow-md"
          align="end"
          sideOffset={4}
          collisionPadding={8}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function ActionMenuItem({ className, ...props }: ComponentProps<typeof DropdownMenu.Item>) {
  return (
    <DropdownMenu.Item
      data-slot="dropdown-menu-item"
      className={cn(
        'flex cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 data-highlighted:bg-zinc-800 [&_svg]:size-4 [&_svg]:shrink-0',
        className,
      )}
      {...props}
    />
  );
}
