import { DayPicker } from '@daypicker/persian';
import * as Popover from '@radix-ui/react-popover';
import { CalendarDays } from 'lucide-react';
import { useState } from 'react';

import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/atoms/button/button';

import '@daypicker/react/style.css';

interface Props {
  id: string;
  value: string;
  availableDates: Set<string>;
  invalid?: boolean;
  placeholder: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef: React.Ref<HTMLButtonElement>;
}

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function parseDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return year && month && day ? new Date(year, month - 1, day) : undefined;
}

export function KpiDatePicker({
  id,
  value,
  availableDates,
  invalid,
  placeholder,
  onChange,
  onBlur,
  inputRef,
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = parseDate(value);
  const firstAvailable = parseDate(availableDates.values().next().value ?? '');
  const label = selected
    ? new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).format(selected)
    : placeholder;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <Button
          id={id}
          ref={inputRef}
          type="button"
          variant="outline"
          aria-invalid={invalid}
          onBlur={onBlur}
          className={cn('w-full justify-between', KPI_LIGHT_FIELD_CLASS)}
        >
          <span>{label}</span>
          <CalendarDays aria-hidden="true" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          dir="rtl"
          align="start"
          sideOffset={4}
          className="z-100 rounded-md border border-gray-300 bg-white p-3 text-gray-900 [color-scheme:light] shadow-lg"
        >
          <DayPicker
            mode="single"
            selected={selected}
            defaultMonth={selected ?? firstAvailable}
            autoFocus
            disabled={(date) => !availableDates.has(dateKey(date))}
            onSelect={(date) => {
              if (date) {
                onChange(dateKey(date));
                setOpen(false);
              }
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
