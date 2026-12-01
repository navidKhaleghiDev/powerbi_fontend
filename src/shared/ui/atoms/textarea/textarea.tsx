import { cn } from '@/shared/lib/utils';

import { textareaVariants } from './style';

import type { TextareaProps } from './type';

function Textarea({ className, ...props }: TextareaProps) {
  return <textarea data-slot="textarea" className={cn(textareaVariants(), className)} {...props} />;
}

export { Textarea };
