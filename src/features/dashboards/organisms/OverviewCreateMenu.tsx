import { useNavigate } from '@tanstack/react-router';
import { BarChart3, ChevronDown, Database, Layers3, LayoutDashboard } from 'lucide-react';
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
      | '/$locale/reports/dashboard'
      | '/$locale/reports/sheet'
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
        className="inline-flex! min-h-11.5! min-w-29.5! items-center! justify-center! gap-2.25! rounded-[10px]! border-0! bg-[#2647b1]! px-4! py-2.5! text-base! font-bold! text-white! shadow-[0_4px_12px_rgb(38_71_177/20%)]! transition-[background-color,box-shadow] duration-150 hover:bg-[#1c3998]! hover:shadow-[0_6px_16px_rgb(38_71_177/27%)]! focus-visible:outline-3! focus-visible:outline-offset-3! focus-visible:outline-[#9db8f1]!"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        {t('overviewHome.create')}
        <ChevronDown size={15} aria-hidden />
      </Button>
      {open && (
        <div
          className="absolute top-[calc(100%+6px)] left-0 z-20 grid min-w-52.5 gap-0.5 rounded-lg border border-gray-200 bg-(--overview-surface) p-1.5 shadow-[0_10px_24px_rgb(22_39_75/14%)] rtl:right-0 rtl:left-auto"
          role="menu"
        >
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="w-full! justify-start! border-0! bg-(--overview-surface)! text-[#1f2937]! hover:bg-blue-50! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/reports/dashboard')}
          >
            <LayoutDashboard size={16} aria-hidden />
            {t('kpis.createDashboard')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="w-full! justify-start! border-0! bg-(--overview-surface)! text-[#1f2937]! hover:bg-blue-50! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/reports/sheet')}
          >
            <BarChart3 size={16} aria-hidden />
            {t('localWorkbook.newSheet')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="w-full! justify-start! border-0! bg-(--overview-surface)! text-[#1f2937]! hover:bg-blue-50! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/datasource/semantic-layer')}
          >
            <Layers3 size={16} aria-hidden />
            {t('datasetsLanding.semanticTitle')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            role="menuitem"
            className="w-full! justify-start! border-0! bg-(--overview-surface)! text-[#1f2937]! hover:bg-blue-50! hover:text-[#111827]!"
            onClick={() => navigateTo('/$locale/datasource/mart')}
          >
            <Database size={16} aria-hidden />
            {t('datasetsLanding.martsTitle')}
          </Button>
        </div>
      )}
    </div>
  );
}
