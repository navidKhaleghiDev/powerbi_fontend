import { useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useDeleteKpiChart } from '@/features/kpis/api/kpi-hooks';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

interface OverviewSheetCardProps {
  chart: {
    id: number;
    title: string;
    description: string | null;
    dashboards: number[];
  };
}

export function OverviewSheetCard({ chart }: OverviewSheetCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();

  const remove = useDeleteKpiChart();

  return (
    <>
      <article className="group relative min-w-0">
        <button
          className="flex h-full w-full min-w-0 flex-col items-stretch gap-2.5 rounded-[14px] border border-[#dfe7f1] bg-(--overview-surface) p-3 text-start text-[#111827] shadow-[0_5px_18px_rgb(29_57_100/4%)] transition-all hover:-translate-y-0.5 hover:border-blue-700 hover:shadow-[0_12px_28px_rgb(29_57_100/10%)]"
          type="button"
          aria-label={`${t('overviewHome.openSheet')}: ${chart.title}`}
          onClick={() =>
            void navigate({
              to: '/$locale/reports/sheet/$sheetId',
              params: { locale, sheetId: String(chart.id) },
            })
          }
        >
          <span
            className="block h-[150px] w-full shrink-0 overflow-hidden rounded-lg bg-[#f5f6f8] p-2.5"
            aria-hidden="true"
          >
            <span className="block h-full w-full overflow-hidden rounded-lg border border-[#e1e5eb] bg-(--overview-surface) p-2.5">
              <svg
                viewBox="0 0 100 60"
                preserveAspectRatio="none"
                className="block h-full w-full"
                aria-hidden
              >
                <path d="M2 50H98M2 35H98M2 20H98" stroke="#eef0f4" strokeWidth="1" />
                <polyline
                  points="2,45 18,39 30,42 48,28 62,32 78,16 90,21 98,8"
                  fill="none"
                  stroke="#536dc3"
                  strokeWidth="3"
                />
              </svg>
            </span>
          </span>
          <strong className="px-1.25 text-[15px]">{chart.title}</strong>
          <span className="flex w-full items-center justify-between px-1.25 text-xs text-[#667892]">
            <span>{chart.description || t('overviewHome.openSheet')}</span>
          </span>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="pointer-events-none absolute inset-e-2.5 top-2.5 z-1 bg-[#ffffffe6] text-[#8a4050] opacity-0 shadow-[0_1px_5px_rgb(25_45_75/10%)] transition group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-[#fff0f2] hover:text-[#b4233e]"
          aria-label={`${t('localWorkbook.deleteSavedChart')}: ${chart.title}`}
          disabled={remove.isPending}
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 size={15} aria-hidden />
        </Button>
      </article>
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <header>
          <DialogTitle>
            {t('localWorkbook.deleteSavedChart')}: {chart.title}
          </DialogTitle>
        </header>
        <p>{t('localWorkbook.confirmDeleteSavedChart')}</p>
        {remove.isError && <p role="alert">{remove.error.message}</p>}
        <footer className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            disabled={remove.isPending}
            onClick={() => remove.mutate(chart.id, { onSuccess: () => setDeleteOpen(false) })}
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
