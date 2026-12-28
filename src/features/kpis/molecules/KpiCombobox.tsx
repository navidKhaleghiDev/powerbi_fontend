import * as Popover from '@radix-ui/react-popover';
import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Plus } from 'lucide-react';
import { Children, isValidElement, useId, useState, type ReactNode, type Ref } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { KPI_LIGHT_FIELD_CLASS } from '@/features/kpis/lib/kpi-field-style';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/atoms/button/button';
import { SelectOption } from '@/shared/ui/atoms/select/select';

import type { SelectOptionProps } from '@/shared/ui/atoms/select/type';

export interface KpiComboboxProps {
  id?: string;
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  required?: boolean;
  clearLabel?: string;
  selectionIndicator?: 'check' | 'radio';
  optionDescriptions?: Readonly<Record<string, string>>;
  createLabel?: string;
  onCreate?: () => void;
  emptyLabel?: string;
  footer?: ReactNode;
  className?: string;
  children: ReactNode;
  inputRef?: Ref<HTMLButtonElement>;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

export function KpiCombobox({
  id,
  name,
  value,
  onValueChange,
  onBlur,
  disabled,
  required,
  clearLabel,
  selectionIndicator = 'check',
  optionDescriptions,
  createLabel,
  onCreate,
  emptyLabel,
  footer,
  className,
  children,
  inputRef,
  'aria-invalid': invalid,
  'aria-describedby': describedBy,
}: KpiComboboxProps) {
  const [open, setOpen] = useState(false);
  const t = useTranslations('kpiCreate');
  const direction = useLocale() === 'fa' ? 'rtl' : 'ltr';
  const listId = useId();
  const options = Children.toArray(children).filter(
    (child): child is React.ReactElement<SelectOptionProps> =>
      isValidElement<SelectOptionProps>(child) && child.type === SelectOption,
  );
  const selected = options.find((option) => option.props.value === value);
  const placeholder =
    options.find((option) => option.props.value === '')?.props.children ?? t('chooseOption');

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={value} disabled={disabled} />}
      <Popover.Trigger asChild>
        <Button
          id={id}
          dir={direction}
          ref={inputRef}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          aria-required={required}
          disabled={disabled}
          onBlur={onBlur}
          className={cn(
            'w-full min-w-0 justify-between text-start',
            className,
            KPI_LIGHT_FIELD_CLASS,
          )}
        >
          <span className="min-w-0 truncate">{selected?.props.children ?? placeholder}</span>
          <ChevronsUpDown className="size-4 shrink-0 opacity-60" aria-hidden="true" />
        </Button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          dir={direction}
          align="start"
          sideOffset={4}
          className="z-150 w-(--radix-popover-trigger-width) max-w-[calc(100vw-1rem)] overflow-hidden rounded-md border border-gray-300 bg-white text-gray-900 [color-scheme:light] shadow-md"
        >
          <Command label={t('searchOptions')}>
            <Command.Input
              placeholder={t('searchOptions')}
              className="h-10 w-full border-b border-gray-300 bg-white px-3 text-start text-sm text-gray-900 outline-none placeholder:text-gray-500"
            />
            <Command.List id={listId} className="max-h-60 overflow-y-auto overscroll-contain p-1">
              <Command.Empty className="px-3 py-4 text-sm text-gray-600">
                {emptyLabel ?? t('noOptions')}
              </Command.Empty>
              {clearLabel && value && (
                <Command.Item
                  value={clearLabel}
                  onSelect={() => {
                    onValueChange('');
                    setOpen(false);
                  }}
                  className="cursor-pointer rounded-sm px-3 py-2 text-sm text-gray-600 data-[selected=true]:bg-gray-100"
                >
                  {clearLabel}
                </Command.Item>
              )}
              {options
                .filter((option) => option.props.value !== '')
                .map((option) => (
                  <Command.Item
                    key={option.props.value}
                    value={option.props.value}
                    keywords={[
                      typeof option.props.children === 'string' ? option.props.children : '',
                      optionDescriptions?.[option.props.value] ?? '',
                    ]}
                    onSelect={() => {
                      onValueChange(option.props.value);
                      setOpen(false);
                    }}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-sm px-3 py-2 text-sm data-[selected=true]:bg-gray-100"
                  >
                    {selectionIndicator === 'radio' && (
                      <span
                        aria-hidden="true"
                        className={`flex size-4 shrink-0 items-center justify-center rounded-full border ${value === option.props.value ? 'border-border-brand' : 'border-border-default'}`}
                      >
                        {value === option.props.value && (
                          <span className="size-2 rounded-full bg-action-brand-default" />
                        )}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">{option.props.children}</span>
                    {optionDescriptions?.[option.props.value] ? (
                      <code
                        dir="ltr"
                        title={optionDescriptions[option.props.value]}
                        className="max-w-1/2 truncate text-start font-mono text-xs font-normal text-text-tertiary"
                      >
                        {optionDescriptions[option.props.value]}
                      </code>
                    ) : null}
                    {selectionIndicator === 'check' && value === option.props.value && (
                      <Check className="size-4" aria-hidden="true" />
                    )}
                  </Command.Item>
                ))}
              {onCreate && createLabel && (
                <Command.Item
                  forceMount
                  value="__create-new__"
                  onSelect={() => {
                    setOpen(false);
                    onCreate();
                  }}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm text-icon-brand data-[selected=true]:bg-gray-100"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  {createLabel}
                </Command.Item>
              )}
            </Command.List>
          </Command>
          {footer ? <div className="border-t border-border-default p-2">{footer}</div> : null}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
