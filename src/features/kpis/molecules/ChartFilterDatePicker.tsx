import { DayPicker as PersianDayPicker } from '@daypicker/persian';
import { DayPicker } from '@daypicker/react';
import * as Popover from '@radix-ui/react-popover';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';
import { useLocale } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import '@daypicker/react/style.css';

interface PropsType {
  value: string;
  label: string;
  placeholder: string;
  min?: string;
  max?: string;
  onChange: (value: string) => void;
}

function parseDate(value?: string) {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function ChartFilterDatePicker({
  value,
  label,
  placeholder,
  min,
  max,
  onChange,
}: PropsType) {
  const [open, setOpen] = useState(false);
  const locale = useLocale();
  const persian = locale === 'fa';
  const Calendar = persian ? PersianDayPicker : DayPicker;
  const selected = parseDate(value);
  const minimum = parseDate(min);
  const maximum = parseDate(max);
  const formatted = selected
    ? new Intl.DateTimeFormat(persian ? 'fa-IR-u-ca-persian' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(selected)
    : placeholder;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={`${label}${selected ? `: ${formatted}` : ''}`}
          className="h-10! w-full min-w-0 justify-between gap-2 rounded-md border-border-default! bg-surface-default! px-3 text-xs font-normal text-text-primary! hover:bg-surface-muted!"
        >
          <span className={selected ? 'truncate' : 'truncate text-text-tertiary'}>{formatted}</span>
          <CalendarDays className="size-4 shrink-0 text-text-tertiary" aria-hidden />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          dir={persian ? 'rtl' : 'ltr'}
          align="start"
          sideOffset={4}
          collisionPadding={12}
          aria-label={label}
          className="z-100 max-w-[calc(100vw-1.5rem)] rounded-md border border-border-default bg-surface-default p-3 text-text-primary shadow-lg [--rdp-accent-background-color:var(--surface-info-subtle)] [--rdp-accent-color:var(--text-info)]"
        >
          <Calendar
            mode="single"
            dir={persian ? 'rtl' : 'ltr'}
            selected={selected}
            defaultMonth={selected ?? minimum ?? maximum}
            autoFocus
            disabled={(date) => Boolean((minimum && date < minimum) || (maximum && date > maximum))}
            onSelect={(date) => {
              if (!date) return;
              onChange(
                `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
              );
              setOpen(false);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
