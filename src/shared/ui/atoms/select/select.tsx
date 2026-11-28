import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Children, isValidElement, type ComponentProps, type ReactNode } from 'react';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';

type SelectOptionProps = ComponentProps<typeof Select.Item>;

export const SelectOption = ({ children, value, className, ...props }: SelectOptionProps) => (
  <Select.Item
    data-slot="select-item"
    value={`option:${value}`}
    className={cn(
      'relative flex w-full cursor-default items-center rounded-sm py-1.5 ps-2 pe-8 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50',
      className,
    )}
    {...props}
  >
    <Select.ItemText>{children}</Select.ItemText>
    <Select.ItemIndicator className="absolute end-2">
      <Check className="size-4" />
    </Select.ItemIndicator>
  </Select.Item>
);

export const SelectOptionGroup = ({ label, children }: { label: string; children: ReactNode }) => (
  <Select.Group>
    <Select.Label className="px-2 py-1.5 text-xs text-slate-500 dark:text-zinc-400">
      {label}
    </Select.Label>
    {children}
  </Select.Group>
);

export type SelectFieldProps = ComponentProps<typeof Select.Trigger> & {
  value: string;
  onValueChange: (value: string) => void;
  required?: boolean;
};

export const SelectField = ({
  children,
  className,
  value,
  onValueChange,
  disabled,
  name,
  required,
  ...triggerProps
}: SelectFieldProps) => {
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const options = Children.toArray(children);
  const emptyOption = options.find(
    (option) =>
      isValidElement<SelectOptionProps>(option) &&
      option.type === SelectOption &&
      option.props.value === '',
  );

  return (
    <Select.Root
      value={value === '' ? '' : `option:${value}`}
      onValueChange={(selection) => onValueChange(selection.slice('option:'.length))}
      dir={dir}
      disabled={disabled}
      required={required}
    >
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <Select.Trigger
        data-slot="select-trigger"
        aria-required={required}
        className={cn(
          'flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-slate-300 bg-transparent px-3 py-1 text-start text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-zinc-400/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-700 dark:bg-slate-300/30 [&>[data-slot=select-value]]:min-w-0 [&>[data-slot=select-value]]:truncate',
          className,
        )}
        {...triggerProps}
      >
        <Select.Value
          data-slot="select-value"
          placeholder={
            isValidElement<SelectOptionProps>(emptyOption) ? emptyOption.props.children : undefined
          }
        />
        <Select.Icon asChild>
          <ChevronDown className="size-4 shrink-0 opacity-60" aria-hidden />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          data-slot="select-content"
          position="popper"
          align="start"
          sideOffset={4}
          className="z-[150] max-h-(--radix-select-content-available-height) max-w-[calc(100vw-1rem)] min-w-(--radix-select-trigger-width) overflow-hidden rounded-md border shadow-md"
        >
          <Select.ScrollUpButton className="flex justify-center py-1">
            <ChevronUp className="size-4" />
          </Select.ScrollUpButton>
          <Select.Viewport className="p-1">{options}</Select.Viewport>
          <Select.ScrollDownButton className="flex justify-center py-1">
            <ChevronDown className="size-4" />
          </Select.ScrollDownButton>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
};
