import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useDeleteDashboard } from '@/features/dashboards/api/dashboard-api';
import { PreviewCard } from '@/shared/components/molecules/PreviewCard';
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

  const remove = useDeleteDashboard();

  return (
    <>
      <PreviewCard
        title={dashboard.title}
        description={dashboard.description || t('kpis.openDashboard')}
        preview={
          <span className="grid h-full gap-2 rounded-md bg-[#edf8fe] p-3" aria-hidden>
            <span className="flex h-[34px] gap-2" dir="ltr">
              <span className="flex flex-1 flex-col items-end justify-center gap-1 rounded border border-[#e5e7eb] bg-[#fff] px-2">
                <i className="h-1 w-[17px] rounded-sm bg-[#f4f7fa]" />
                <i className="h-1.5 w-[25px] rounded-sm bg-[#c7e7f7]" />
              </span>
              <span className="flex flex-1 flex-col items-end justify-center gap-1 rounded border border-[#e5e7eb] bg-[#fff] px-2">
                <i className="h-1 w-[26px] rounded-sm bg-[#f4f7fa]" />
                <i className="h-1.5 w-[34px] rounded-sm bg-[#2647b1]" />
              </span>
              <span className="flex flex-1 flex-col items-end justify-center gap-1 rounded border border-[#e5e7eb] bg-[#fff] px-2">
                <i className="h-1 w-[19px] rounded-sm bg-[#f4f7fa]" />
                <i className="h-1.5 w-[27px] rounded-sm bg-[#2563eb]" />
              </span>
            </span>
            <span className="flex min-h-0 gap-2" dir="ltr">
              <span className="flex flex-1 items-end justify-around gap-1.25 overflow-hidden rounded-md border border-[#e5e7eb] bg-[#fff] px-3 pt-8 pb-2">
                <i className="h-[32%] flex-1 rounded-sm bg-[#c7e7f7]" />
                <i className="h-[52%] flex-1 rounded-sm bg-[#c7e7f7]" />
                <i className="h-[41%] flex-1 rounded-sm bg-[#c7e7f7]" />
                <i className="h-[68%] flex-1 rounded-sm bg-[#c7e7f7]" />
                <i className="h-[54%] flex-1 rounded-sm bg-[#c7e7f7]" />
                <i className="h-[84%] flex-1 rounded-sm bg-[#2647b1]" />
                <i className="h-[66%] flex-1 rounded-sm bg-[#c7e7f7]" />
              </span>
              <span className="flex flex-1 items-end justify-around overflow-hidden rounded-md border border-[#e1e5eb] bg-[repeating-linear-gradient(to_bottom,#fff_0_25%,#eef0f4_26%_27%)]">
                <svg viewBox="0 0 100 60" className="h-full w-full" aria-hidden>
                  <polyline
                    points="2,45 18,39 30,42 48,28 62,32 78,16 90,21 98,8"
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="1.5"
                  />
                </svg>
              </span>
            </span>
          </span>
        }
        footer={t('kpis.chartCount', { count: dashboard.charts.length })}
        openLabel={t('kpis.openDashboard')}
        deleteLabel={t('overviewHome.deleteCard')}
        deleteDisabled={remove.isPending}
        onOpen={() =>
          void navigate({
            to: '/$locale/reports/dashboard/$dashboardId',
            params: { locale, dashboardId: String(dashboard.id) },
          })
        }
        onEdit={() =>
          void navigate({
            to: '/$locale/reports/dashboard/$dashboardId',
            params: { locale, dashboardId: String(dashboard.id) },
            search: { edit: true },
          })
        }
        onDelete={() => setDeleteOpen(true)}
      />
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
