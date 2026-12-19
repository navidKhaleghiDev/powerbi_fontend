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

const previewMetrics = [
  {
    labelClassName: 'w-[17px]',
    valueClassName: 'w-[25px] bg-[#c7e7f7]',
  },
  {
    labelClassName: 'w-[26px]',
    valueClassName: 'w-[34px] bg-[#2647b1]',
  },
  {
    labelClassName: 'w-[19px]',
    valueClassName: 'w-[27px] bg-[#2563eb]',
  },
] as const;

const previewBars = [
  'h-[32%] bg-[#c7e7f7]',
  'h-[52%] bg-[#c7e7f7]',
  'h-[41%] bg-[#c7e7f7]',
  'h-[68%] bg-[#c7e7f7]',
  'h-[54%] bg-[#c7e7f7]',
  'h-[84%] bg-[#2647b1]',
  'h-[66%] bg-[#c7e7f7]',
] as const;

function DashboardCardPreview() {
  return (
    <span className="grid h-full gap-2 rounded-md bg-[#edf8fe] p-3" aria-hidden="true" dir="ltr">
      <span className="flex h-8.5 gap-2">
        {previewMetrics.map(({ labelClassName, valueClassName }) => (
          <span
            key={labelClassName}
            className="flex flex-1 flex-col items-end justify-center gap-1 rounded border border-[#e5e7eb] bg-white px-2"
          >
            <i className={`h-1 rounded-sm bg-[#f4f7fa] ${labelClassName}`} />

            <i className={`h-1.5 rounded-sm ${valueClassName}`} />
          </span>
        ))}
      </span>

      <span className="flex min-h-0 gap-2">
        <span className="flex flex-1 items-end justify-around gap-1.25 overflow-hidden rounded-md border border-[#e5e7eb] bg-white px-3 pt-8 pb-2">
          {previewBars.map((className) => (
            <i key={className} className={`flex-1 rounded-sm ${className}`} />
          ))}
        </span>

        <span className="flex flex-1 items-end justify-around overflow-hidden rounded-md border border-[#e1e5eb] bg-[repeating-linear-gradient(to_bottom,#fff_0_25%,#eef0f4_26%_27%)]">
          <svg viewBox="0 0 100 60" className="size-full" aria-hidden="true">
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
  );
}

export function OverviewDashboardCard({ dashboard }: OverviewDashboardCardProps) {
  const [deleteOpen, setDeleteOpen] = useState(false);

  const t = useTranslations();
  const locale = useLocale();
  const navigate = useNavigate();

  const {
    isPending: removePending,
    isError: removeError,
    error: removeErrorDetails,
    mutate: removeDashboard,
  } = useDeleteDashboard();

  return (
    <>
      <PreviewCard
        title={dashboard.title}
        description={dashboard.description || t('kpis.openDashboard')}
        preview={<DashboardCardPreview />}
        footer={t('kpis.chartCount', {
          count: dashboard.charts.length,
        })}
        openLabel={t('kpis.openDashboard')}
        deleteLabel={t('overviewHome.deleteCard')}
        deleteDisabled={removePending}
        onOpen={() =>
          void navigate({
            to: '/$locale/reports/dashboard/$dashboardId',
            params: {
              locale,
              dashboardId: String(dashboard.id),
            },
          })
        }
        onEdit={() =>
          void navigate({
            to: '/$locale/reports/dashboard/new',
            params: { locale },
            search: {
              dashboardId: dashboard.id,
            },
          })
        }
        onDelete={() => setDeleteOpen(true)}
      />

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <header>
          <DialogTitle>
            {t('localWorkbook.deleteDashboardNamed', {
              name: dashboard.title,
            })}
          </DialogTitle>
        </header>

        <p>
          {t('localWorkbook.confirmDeleteDashboardNamed', {
            name: dashboard.title,
          })}
        </p>

        {removeError && <p role="alert">{removeErrorDetails.message}</p>}

        <footer className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>

          <Button
            type="button"
            disabled={removePending}
            onClick={() =>
              removeDashboard(dashboard.id, {
                onSuccess: () => setDeleteOpen(false),
              })
            }
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
