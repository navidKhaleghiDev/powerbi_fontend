import { cva } from 'class-variance-authority';

export const selectOptionVariants = cva(
  'relative flex w-full cursor-default items-center rounded-sm py-1.5 ps-2 pe-8 text-sm outline-none select-none data-disabled:pointer-events-none data-disabled:opacity-50',
);
export const selectTriggerVariants = cva(
  'flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-slate-300 bg-transparent px-3 py-1 text-start text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-zinc-400/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-red-700 dark:bg-slate-300/30 [&>[data-slot=select-value]]:min-w-0 [&>[data-slot=select-value]]:truncate',
);
