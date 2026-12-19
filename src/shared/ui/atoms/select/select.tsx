import * as Select from '@radix-ui/react-select';
import { Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Children, isValidElement, useId } from 'react';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';

import { selectOptionVariants, selectTriggerVariants } from './style';

import type { SelectFieldProps, SelectOptionProps, SelectOptionGroupProps } from './type';

export function SelectOption({ children, value, className, ...props }: SelectOptionProps) {
  return (
    <Select.Item
      data-slot="select-item"
      value={`option:${value}`}
      className={cn(selectOptionVariants(), className)}
      {...props}
    >
      <Select.ItemText>{children}</Select.ItemText>
      <Select.ItemIndicator className="absolute end-2">
        <Check className="size-4" />
      </Select.ItemIndicator>
    </Select.Item>
  );
}

export function SelectOptionGroup({ label, children }: SelectOptionGroupProps) {
  return (
    <Select.Group>
      <Select.Label className="px-2 py-1.5 text-xs text-slate-500 dark:text-zinc-400">
        {label}
      </Select.Label>
      {children}
    </Select.Group>
  );
}

export function SelectField({
  children,
  className,
  value,
  onValueChange,
  disabled,
  name,
  required,
  error,
  reserveErrorSpace = false,
  id,
  'aria-describedby': describedBy,
  'aria-invalid': invalid,
  ...triggerProps
}: SelectFieldProps) {
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const errorId = `${triggerId}-error`;
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const options = Children.toArray(children);
  const emptyOption = options.find(
    (option) =>
      isValidElement<SelectOptionProps>(option) &&
      option.type === SelectOption &&
      option.props.value === '',
  );

  const control = (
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
        id={triggerId}
        aria-invalid={error ? true : invalid}
        aria-describedby={error ? [describedBy, errorId].filter(Boolean).join(' ') : describedBy}
        aria-required={required}
        className={cn(selectTriggerVariants(), className)}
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

  if (!error && !reserveErrorSpace) return control;

  return (
    <div className="grid min-w-0 gap-2">
      {control}
      <FieldError id={errorId}>{error}</FieldError>
    </div>
  );
}
