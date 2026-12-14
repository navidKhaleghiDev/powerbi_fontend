import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Maximize2, MoreVertical, Pencil, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import type { ReactNode } from 'react';

interface PreviewCardProps {
  title: string;
  description: string;
  preview: ReactNode;
  footer?: ReactNode;
  openLabel: string;
  deleteLabel: string;
  deleteDisabled?: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function PreviewCard({
  title,
  description,
  preview,
  footer,
  openLabel,
  deleteLabel,
  deleteDisabled,
  onOpen,
  onEdit,
  onDelete,
}: PreviewCardProps) {
  const locale = useLocale();
  const t = useTranslations('overviewHome');

  return (
    <article className="group relative flex h-[291px] w-full max-w-[442px] min-w-0 flex-col gap-3 rounded-xl border border-[#e5e7eb] bg-[#fff] px-5 py-4 text-[#111827] scheme-light transition-colors focus-within:bg-[#f9fafb] hover:bg-[#f9fafb]">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`${openLabel}: ${title}`}
        className="block h-[164px] w-full max-w-[400px] shrink-0 overflow-hidden rounded-md border-0 bg-transparent p-0 text-start focus-visible:outline-2 focus-visible:outline-[#2453cf]"
      >
        {preview}
      </button>
      <div className="relative flex min-h-[52px] w-full items-start gap-3">
        <button
          type="button"
          onClick={onOpen}
          aria-label={`${openLabel}: ${title}`}
          className="min-w-0 flex-1 border-0 bg-transparent p-0 text-start group-focus-within:pe-20 group-hover:pe-20 focus-visible:outline-2 focus-visible:outline-[#2453cf] max-[767px]:pe-20"
        >
          <span
            className="block truncate text-[20px] leading-[1.4] font-semibold text-[#111827]"
            title={title}
          >
            {title}
          </span>
          <span className="mt-1 block truncate text-xs leading-[1.4] font-medium text-[#374151]">
            {description}
          </span>
        </button>
        <div className="absolute inset-e-0 top-0 flex items-center gap-2 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 max-[767px]:opacity-100">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={onOpen}
            aria-label={`${openLabel}: ${title}`}
            className="bg-transparent! text-[#374151]! hover:bg-gray-200! hover:text-[#111827]!"
          >
            <Maximize2 className="size-5" aria-hidden />
          </Button>
          <DropdownMenu.Root modal={false} dir={locale === 'fa' ? 'rtl' : 'ltr'}>
            <DropdownMenu.Trigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${t('cardActions')}: ${title}`}
                className="bg-transparent! text-[#374151]! hover:bg-gray-200! hover:text-[#111827]!"
              >
                <MoreVertical className="size-5" aria-hidden />
              </Button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={4}
                collisionPadding={8}
                className="z-[150] min-w-40 rounded-md border border-[#d1d5db] bg-[#f9fafb] p-1 scheme-light shadow-md"
              >
                <DropdownMenu.Item
                  onSelect={onEdit}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm text-[#111827] outline-none data-highlighted:bg-gray-200"
                >
                  <Pencil className="size-4" aria-hidden />
                  {t('editCard')}
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  disabled={deleteDisabled}
                  onSelect={onDelete}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-3 py-2 text-sm text-red-700 outline-none data-disabled:opacity-50 data-highlighted:bg-gray-200"
                >
                  <Trash2 className="size-4" aria-hidden />
                  {deleteLabel}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
      {footer != null && (
        <div className="mt-auto w-full truncate text-end text-xs leading-[1.4] font-medium text-[#4b5563]">
          {footer}
        </div>
      )}
    </article>
  );
}
