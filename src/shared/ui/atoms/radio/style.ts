import { cva } from 'class-variance-authority';

export const radioVariants = cva(
  'inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-current/45 outline-none focus-visible:ring-[3px] focus-visible:ring-zinc-400/50 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-indigo-500',
);
