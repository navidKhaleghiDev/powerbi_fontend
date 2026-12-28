import { cn } from '@/shared/lib/utils';
import { Input } from '@/shared/ui/atoms/input/input';

import type { InputProps } from '@/shared/ui/atoms/input/type';

type SearchInputProps = Omit<InputProps, 'type'>;

export function SearchInput({ className, ...props }: SearchInputProps) {
  return (
    <Input
      {...props}
      type="search"
      className={cn('h-10! max-h-10! min-h-10! py-0! focus-visible:outline-none!', className)}
    />
  );
}
