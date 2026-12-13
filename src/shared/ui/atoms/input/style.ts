import { cva } from 'class-variance-authority';

export const inputVariants = cva([
  'h-[46px] w-full min-w-0 rounded-[var(--workspace-radius-card)] border border-[#4b4b50] bg-[#202023] px-[14px] py-0 text-center text-sm text-[#f5f5f5] shadow-none outline-none transition-[color,box-shadow] selection:bg-zinc-700 selection:text-white file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-slate-900 placeholder:text-[#99999f] disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 forced-colors:border-[CanvasText] forced-colors:bg-[Canvas] forced-colors:text-[CanvasText] pointer-coarse:text-base',
  'focus-visible:border-[#e4e4e7] focus-visible:ring-[3px] focus-visible:ring-[rgb(212_212_216/18%)]',
  'aria-invalid:border-red-700 aria-invalid:ring-red-700/20 dark:aria-invalid:ring-red-700/40',
]);
