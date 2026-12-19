import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { deleteKpiChart, listKpiCharts } from '@/features/kpis/api/kpi-api';
import { KEY_KPI_CHART, KEY_KPI_CHARTS, KEY_KPI_DASHBOARDS } from '@/features/kpis/api/query-keys';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const tabClassName = `
  grid h-10 min-w-35 place-items-center px-4
  text-sm text-[#374151] no-underline
  aria-[current=page]:border-b-2
  aria-[current=page]:border-[#3267ed]
  aria-[current=page]:font-semibold
  aria-[current=page]:text-[#111827]
  [@media(max-width:620px)]:min-w-0
  [@media(max-width:620px)]:flex-1
`;

export function SheetsListView({
  onOpen,
  onCreate,
  openError,
}: {
  onOpen: (id: number) => void;
  onCreate: () => void;
  openError?: string;
}) {
  const locale = useLocale();
  const listing = useTranslations('dashboardListing');
  const overview = useTranslations('overviewHome');
  const analytics = useTranslations('analytics');
  const workbook = useTranslations('localWorkbook');
  const client = useQueryClient();

  const [deleting, setDeleting] = useState<{
    id: number;
    title: string;
  } | null>(null);

  const remove = useMutation({
    mutationFn: deleteKpiChart,
    onSuccess: (_, id) => {
      void client.invalidateQueries({
        queryKey: [...KEY_KPI_CHARTS],
      });

      void client.invalidateQueries({
        queryKey: [...KEY_KPI_CHART, id],
      });

      void client.invalidateQueries({
        queryKey: [...KEY_KPI_DASHBOARDS],
      });

      setDeleting(null);
    },
  });

  const charts = useQuery({
    queryKey: [...KEY_KPI_CHARTS],
    queryFn: ({ signal }) => listKpiCharts(signal),
    meta: { errorPresentation: 'inline' },
  });

  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] [.workspace-editor-shell_&]:min-h-full [.workspace-editor-shell_&]:bg-[#f5f8fc]">
      <div className="min-h-full min-w-0 bg-[#f4f7fa] p-6 text-[#111827]">
        <nav
          className="flex justify-start border-b border-[#e5e7eb]"
          aria-label={listing('categories')}
        >
          <Link className={tabClassName} to="/$locale/reports/dashboard" params={{ locale }}>
            {listing('dashboards')}
          </Link>

          <span className={tabClassName} aria-current="page">
            {listing('sheets')}
          </span>
        </nav>

        <header className="mt-8 mb-6 flex items-center justify-between gap-6 rtl:flex-row-reverse">
          <Button
            type="button"
            className="inline-flex min-h-12! items-center justify-center gap-2 rounded-lg border-0 bg-[#2647b1]! px-5! py-2! text-base font-semibold text-white! no-underline"
            onClick={onCreate}
          >
            <Plus size={16} aria-hidden />
            {overview('createSheet')}
          </Button>

          <div className="text-end rtl:text-right">
            <h1 className="m-0 text-2xl font-semibold">{listing('sheets')}</h1>

            <p className="mt-1 mb-0 text-base text-[#374151]">{listing('sheetsDescription')}</p>
          </div>
        </header>

        <LoadingSkeleton isPending={charts.isPending} />

        {charts.isError && (
          <div
            className="mx-auto my-4 flex max-w-168 items-center justify-between gap-4 rounded-[0.7rem] border border-[#e8caca] bg-[#fff7f7] px-4 py-3 text-[#9c3434]"
            role="alert"
          >
            <p className="m-0">{listing('chartsUnavailable')}</p>

            <Button type="button" variant="outline" onClick={() => void charts.refetch()}>
              {listing('retry')}
            </Button>
          </div>
        )}

        {openError && <p role="alert">{openError}</p>}

        {charts.data?.length === 0 ? (
          <div className="mx-auto my-18 grid w-[min(100%,390px)] justify-items-center gap-2.5 rounded-xl bg-transparent p-7 text-center shadow-none [&_.app-empty-illustration]:mb-1 [&_.app-empty-illustration]:w-[min(100%,260px)]">
            <EmptyStateIllustration />

            <h2 className="m-0 text-lg">{analytics('noSheets')}</h2>

            <p className="m-0 text-[13px] text-[#4b5563]">{analytics('noSheetsHelp')}</p>
          </div>
        ) : charts.data?.length ? (
          <div className="mt-1 grid grid-cols-3 gap-4.5 [@media(max-width:620px)]:grid-cols-1 [@media(max-width:900px)]:grid-cols-2">
            {charts.data.map((chart) => (
              <article className="group relative min-w-0" key={chart.id}>
                <button
                  className="grid! h-full w-full min-w-0 cursor-pointer gap-2.5 rounded-[14px]! border! border-[#dfe7f1]! bg-white! p-3! text-start! text-[#111827]! shadow-[0_5px_18px_rgb(29_57_100/4%)] transition-[border-color,box-shadow,transform] duration-160 ease-[ease] hover:[transform:translateY(-2px)] hover:shadow-[0_12px_28px_rgb(29_57_100/10%)]"
                  type="button"
                  onClick={() => onOpen(chart.id)}
                >
                  <strong className="min-w-0 truncate px-1.25 text-[15px] font-semibold">
                    {chart.title}
                  </strong>

                  <span className="min-w-0 truncate px-1.25 text-xs text-[#667892]">
                    {chart.description || overview('openSheet')}
                  </span>
                </button>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="pointer-events-none absolute end-[0.65rem] top-[0.65rem] z-1 bg-white/92! text-[#8a4050]! opacity-0 shadow-[0_1px_5px_rgb(25_45_75/10%)] group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-[#fff0f2]! hover:text-[#b4233e]!"
                  aria-label={`${workbook('deleteSavedChart')}: ${chart.title}`}
                  onClick={() =>
                    setDeleting({
                      id: chart.id,
                      title: chart.title,
                    })
                  }
                >
                  <Trash2 size={15} aria-hidden />
                </Button>
              </article>
            ))}
          </div>
        ) : null}

        <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
          <header>
            <DialogTitle>
              {workbook('deleteSavedChart')}: {deleting?.title}
            </DialogTitle>
          </header>

          <p>{workbook('confirmDeleteSavedChart')}</p>

          {remove.isError && <p role="alert">{remove.error.message}</p>}

          <footer dir="ltr" className="mt-4 flex justify-start gap-2">
            <Button type="button" variant="outline" onClick={() => setDeleting(null)}>
              {locale === 'fa' ? 'انصراف' : 'Cancel'}
            </Button>

            <Button
              type="button"
              disabled={remove.isPending}
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
              }}
            >
              {locale === 'fa' ? 'حذف' : 'Delete'}
            </Button>
          </footer>
        </Dialog>
      </div>
    </div>
  );
}
