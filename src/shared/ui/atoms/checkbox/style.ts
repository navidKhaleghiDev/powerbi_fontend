import { cva } from 'class-variance-authority';

export const checkboxVariants = cva(
  'peer inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-current/45 shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-zinc-400/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-700 data-[state=checked]:border-indigo-600 data-[state=checked]:bg-indigo-600 data-[state=checked]:text-white data-[state=indeterminate]:border-indigo-600 data-[state=indeterminate]:bg-indigo-600 data-[state=indeterminate]:text-white',
);
