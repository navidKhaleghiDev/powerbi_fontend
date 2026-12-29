import { useNavigate } from '@tanstack/react-router';
import { ChevronDown, Database, FilePlus2, Layers3, LayoutGrid, WalletCards } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useOutsideClick } from '@/shared/hooks/useOutsideClick';
import { Button } from '@/shared/ui/atoms/button/button';

const createMenuItems = [
  {
    label: 'financialDashboards.title',
    to: '/$locale/reports/financial',
    icon: WalletCards,
  },
  {
    label: 'kpis.createDashboard',
    to: '/$locale/reports/dashboard/new',
    icon: LayoutGrid,
  },
  {
    label: 'localWorkbook.newSheet',
    to: '/$locale/reports/sheet/new',
    icon: FilePlus2,
  },
  {
    label: 'datasetsLanding.semanticTitle',
    to: '/$locale/datasource/semantic-layer',
    icon: Layers3,
  },
  {
    label: 'datasetsLanding.martsTitle',
    to: '/$locale/datasource/mart',
    icon: Database,
  },
] as const;

type CreateMenuRoute = (typeof createMenuItems)[number]['to'];

export function OverviewCreateMenu() {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();

  useOutsideClick(menuRef, () => setOpen(false), open);

  function navigateTo(to: CreateMenuRoute) {
    setOpen(false);
    void navigate({ to, params: { locale } });
  }

  return (
    <div
      ref={menuRef}
      className="relative shrink-0"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setOpen(false);
        }
      }}
    >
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
          className="absolute end-0 top-[calc(100%+6px)] z-20 grid w-55 gap-1 rounded-md border border-gray-300 bg-gray-50 p-2 shadow-[0_2px_4px_-2px_#0000000f,0_4px_6px_-1px_#0000001a]"
          role="menu"
        >
          {createMenuItems.map(({ label, to, icon: Icon }) => (
            <Button
              key={to}
              type="button"
              variant="ghost"
              role="menuitem"
              className="h-10! w-full! justify-start! gap-2! rounded-lg! border-0! bg-transparent! px-3! text-sm! leading-[1.4]! font-normal! text-gray-900! hover:bg-gray-200! hover:text-gray-900!"
              onClick={() => navigateTo(to)}
            >
              <Icon className="size-5 text-gray-700" aria-hidden />

              {t(label)}
            </Button>
          ))}
        </div>
      )}
    </div>
  );
}
