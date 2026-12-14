import { useNavigate } from '@tanstack/react-router';
import { ChevronDown, Database, FilePlus2, Layers3, LayoutGrid } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { Button } from '@/shared/ui/atoms/button/button';

export function OverviewCreateMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();

  useOutsideClick(menuRef, () => setOpen(false), open);

  function navigateTo(
    to:
      | '/$locale/reports/dashboard/new'
      | '/$locale/reports/sheet/new'
      | '/$locale/datasource/semantic-layer'
      | '/$locale/datasource/mart',
  ) {
    setOpen(false);
    void navigate({ to, params: { locale } });
  }

  return (
    <div ref={menuRef} className="relative shrink-0">
      <Button
        type="button"
        className="inline-flex! h-12! min-w-22.5! items-center! justify-center! gap-3! rounded-sm! border-0! bg-[#2647b1]! px-5! py-2! text-base! leading-none! font-semibold! text-white! shadow-none! transition-colors duration-150 hover:bg-[#1c3998]! focus-visible:outline-3! focus-visible:outline-offset-3! focus-visible:outline-[#9db8f1]!"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {t('overviewHome.create')}
        <ChevronDown size={20} className={open ? 'rotate-180' : undefined} aria-hidden />
      </Button>
      {open && (
        <div
          className="absolute top-[calc(100%+6px)] right-0 z-20 grid w-55 gap-1 rounded-md border border-[#d1d5db] bg-[#f9fafb] p-2 shadow-[0_2px_4px_-2px_#0000000f,0_4px_6px_-1px_#0000001a] rtl:right-auto rtl:left-0"
          role="menu"
        >
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="h-10! w-full! justify-start! gap-2! rounded-lg! border-0! bg-transparent! px-3! text-sm! leading-[1.4]! font-normal! text-[#111827]! hover:bg-gray-200! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/reports/dashboard/new')}
          >
            <LayoutGrid className="size-5 text-[#374151]" aria-hidden />
            {t('kpis.createDashboard')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="h-10! w-full! justify-start! gap-2! rounded-lg! border-0! bg-transparent! px-3! text-sm! leading-[1.4]! font-normal! text-[#111827]! hover:bg-gray-200! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/reports/sheet/new')}
          >
            <FilePlus2 className="size-5 text-[#374151]" aria-hidden />
            {t('localWorkbook.newSheet')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="h-10! w-full! justify-start! gap-2! rounded-lg! border-0! bg-transparent! px-3! text-sm! leading-[1.4]! font-normal! text-[#111827]! hover:bg-gray-200! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/datasource/semantic-layer')}
          >
            <Layers3 className="size-5 text-[#374151]" aria-hidden />
            {t('datasetsLanding.semanticTitle')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="h-10! w-full! justify-start! gap-2! rounded-lg! border-0! bg-transparent! px-3! text-sm! leading-[1.4]! font-normal! text-[#111827]! hover:bg-gray-200! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/datasource/mart')}
          >
            <Database className="size-5 text-[#374151]" aria-hidden />
            {t('datasetsLanding.martsTitle')}
          </Button>
        </div>
      )}
    </div>
  );
}
