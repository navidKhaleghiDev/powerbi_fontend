import * as RadioGroupPrimitive from '@radix-ui/react-radio-group';
import { useLocale } from 'use-intl';

import { cn } from '@/shared/lib/utils';

import { radioVariants } from './style';

import type { RadioGroupProps, RadioProps } from './type';

export function RadioGroup(props: RadioGroupProps) {
  const dir = useLocale() === 'fa' ? 'rtl' : 'ltr';
  return <RadioGroupPrimitive.Root data-slot="radio-group" dir={dir} {...props} />;
}

export function Radio({ className, ...props }: RadioProps) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(radioVariants(), className)}
      {...props}
    >
      <RadioGroupPrimitive.Indicator className="size-2 rounded-full bg-indigo-500" />
    </RadioGroupPrimitive.Item>
  );
}
