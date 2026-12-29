import { Controller, type Control, type FieldPathByValue } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

import type { FinancialFormValues } from '../lib/financial-form';

interface PropsType {
  control: Control<FinancialFormValues>;
  name: FieldPathByValue<FinancialFormValues, string>;
  label: string;
  placeholder: string;
  options: { value: string; label: string }[];
  onChange?: (value: string) => void;
}

export function FinancialSelectField({
  control,
  name,
  label,
  placeholder,
  options,
  onChange,
}: PropsType) {
  const t = useTranslations('financialDashboards');
  return (
    <label className="grid min-w-0 content-start gap-1.5 text-xs text-text-secondary">
      <span>{label}</span>
      <Controller
        control={control}
        name={name}
        render={({ field, fieldState: { error } }) => (
          <SelectField
            name={field.name}
            value={field.value}
            onBlur={field.onBlur}
            ref={field.ref}
            onValueChange={(value) => {
              field.onChange(value);
              onChange?.(value);
            }}
            aria-label={label}
            className="h-10 w-full min-w-0 rounded-md border-border-default bg-surface-default text-sm text-text-primary"
            error={error ? t(`validation.${error.message ?? 'required'}`) : undefined}
          >
            <SelectOption value="">{placeholder}</SelectOption>
            {options.map((option) => (
              <SelectOption key={option.value} value={option.value}>
                {option.label}
              </SelectOption>
            ))}
          </SelectField>
        )}
      />
    </label>
  );
}
