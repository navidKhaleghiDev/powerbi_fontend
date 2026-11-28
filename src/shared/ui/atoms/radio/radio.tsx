import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';

import type { ComponentProps } from 'react';

export const RadioGroup = (props: ComponentProps<typeof RadioGroupPrimitive.Root>) => {
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  return <RadioGroupPrimitive.Root data-slot="radio-group" dir={dir} {...props} />;
};

export const Radio = ({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) => (
  <RadioGroupPrimitive.Item
    data-slot="radio-group-item"
    className={cn(
      'inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-current/45 outline-none focus-visible:ring-[3px] focus-visible:ring-zinc-400/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-indigo-500',
      className,
    )}
    {...props}
  >
    <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-indigo-500" />
  </RadioGroupPrimitive.Item>
);
