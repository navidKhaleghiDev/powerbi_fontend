import { useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useDeleteKpiDashboard } from '@/features/kpis/api/kpi-hooks';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

interface OverviewDashboardCardProps {
  dashboard: {
    id: number;
    title: string;
    description: string | null;
    charts: number[];
  };
}

export function OverviewDashboardCard({ dashboard }: OverviewDashboardCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();

  const remove = useDeleteKpiDashboard();

  return (
    <>
      <article className="group relative min-w-0 overflow-hidden rounded-[14px] border border-[#d4dfed] bg-(--overview-surface) text-[#253b5c] shadow-[0_4px_18px_rgb(30_54_94/6%)] transition-[border-color,box-shadow,transform] duration-150 focus-within:-translate-y-0.5 focus-within:border-[#719ddb] focus-within:shadow-[0_10px_26px_rgb(39_75_137/13%)] hover:-translate-y-0.5 hover:border-[#719ddb] hover:shadow-[0_10px_26px_rgb(39_75_137/13%)]">
        <button
          className="block w-full min-w-0 rounded-none border-0 bg-transparent p-0 text-start text-inherit focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#4779d0]"
          type="button"
          aria-label={`${t('kpis.openDashboard')}: ${dashboard.title}`}
          onClick={() =>
            void navigate({
              to: '/$locale/reports/dashboard/$dashboardId',
              params: { locale, dashboardId: String(dashboard.id) },
            })
          }
        >
          <span className="mx-3 mt-3 grid h-37.5 gap-2 rounded-xl bg-[#f3f5f8] p-2.5" aria-hidden>
            <span className="flex h-8 gap-1.5">
              <i className="flex-1 rounded-[5px] border border-[#e1e5eb] bg-[linear-gradient(#fff_70%,#d7e4ff_70%)]" />
              <i className="flex-1 rounded-[5px] border border-[#e1e5eb] bg-[linear-gradient(#fff_70%,#d7e4ff_70%)]" />
              <i className="flex-1 rounded-[5px] border border-[#e1e5eb] bg-[linear-gradient(#fff_70%,#d7e4ff_70%)]" />
            </span>
            <span className="flex min-h-0 gap-1.75">
              <span className="flex flex-1 items-end justify-around gap-1.25 overflow-hidden rounded-md border border-[#e1e5eb] bg-(--overview-surface) px-2 pt-2">
                <i className="h-[45%] flex-1 rounded-t-[3px] bg-[#b9d8fa]" />
                <i className="h-[70%] flex-1 rounded-t-[3px] bg-[#b9d8fa]" />
                <i className="h-[55%] flex-1 rounded-t-[3px] bg-[#b9d8fa]" />
                <i className="h-[85%] flex-1 rounded-t-[3px] bg-[#536dc3]" />
                <i className="h-[65%] flex-1 rounded-t-[3px] bg-[#b9d8fa]" />
              </span>
              <span className="flex flex-1 items-end justify-around overflow-hidden rounded-md border border-[#e1e5eb] bg-[repeating-linear-gradient(to_bottom,#fff_0_25%,#eef0f4_26%_27%)]">
                <svg viewBox="0 0 100 60" className="h-full w-full" aria-hidden>
                  <polyline
                    points="2,45 18,39 30,42 48,28 62,32 78,16 90,21 98,8"
                    fill="none"
                    stroke="#aebfe0"
                    strokeWidth="3"
                  />
                </svg>
              </span>
            </span>
          </span>
          <span className="grid min-w-0 grid-cols-1 gap-1.5 p-4">
            <strong
              className="min-w-0 overflow-hidden text-[15px] text-ellipsis whitespace-nowrap"
              title={dashboard.title}
            >
              {dashboard.title}
            </strong>
            <span className="overflow-hidden px-1.25 text-[13px] text-ellipsis whitespace-nowrap text-[#62738e]">
              {dashboard.description || t('kpis.openDashboard')}
            </span>
            <span className="mt-1 flex items-center justify-between border-t border-transparent pt-1.5 text-[#64748b]">
              <small className="font-semibold">
                {t('kpis.chartCount', { count: dashboard.charts.length })}
              </small>
            </span>
          </span>
        </button>
        <IconTooltip label={t('localWorkbook.deleteDashboardNamed', { name: dashboard.title })}>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="pointer-events-none absolute inset-e-2.5 top-2.5 z-1 bg-[#ffffffe6] text-[#8a4050] opacity-0 shadow-[0_1px_5px_rgb(25_45_75/10%)] transition group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-[#fff0f2] hover:text-[#b4233e]"
            disabled={remove.isPending}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={15} aria-hidden />
          </Button>
        </IconTooltip>
      </article>
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <header>
          <DialogTitle>
            {t('localWorkbook.deleteDashboardNamed', { name: dashboard.title })}
          </DialogTitle>
        </header>
        <p>{t('localWorkbook.confirmDeleteDashboardNamed', { name: dashboard.title })}</p>
        {remove.isError && <p role="alert">{remove.error.message}</p>}
        <footer className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            disabled={remove.isPending}
            onClick={() => remove.mutate(dashboard.id, { onSuccess: () => setDeleteOpen(false) })}
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
