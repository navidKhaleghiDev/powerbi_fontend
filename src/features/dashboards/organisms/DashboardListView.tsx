import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { deleteKpiDashboard, listKpiDashboards } from '@/features/kpis/api/kpi-api';
import { KEY_KPI_DASHBOARDS } from '@/features/kpis/api/query-keys';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const tabClassName = `
  grid h-10 min-w-35 place-items-center px-4
  text-sm text-gray-700 no-underline
  aria-[current=page]:border-b-2
  aria-[current=page]:border-[#3267ed]
  aria-[current=page]:font-semibold
  aria-[current=page]:text-gray-900
  [@media(max-width:620px)]:min-w-0
  [@media(max-width:620px)]:flex-1
`;

const previewPanelClassName = `
  flex flex-1 items-end justify-around
  overflow-hidden rounded-md
  border border-[#e1e5eb] bg-white
`;

export function DashboardListView({
  onOpen,
  onCreate,
}: {
  onOpen: (id: number) => void;
  onCreate: () => void;
}) {
  const locale = useLocale();
  const t = useTranslations('kpis');
  const listing = useTranslations('dashboardListing');
  const workbook = useTranslations('localWorkbook');
  const client = useQueryClient();

  const [deleting, setDeleting] = useState<{
    id: number;
    title: string;
  } | null>(null);

  const remove = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: () => {
      void client.invalidateQueries({
        queryKey: [...KEY_KPI_DASHBOARDS],
      });
      setDeleting(null);
    },
  });

  const dashboards = useQuery({
    queryKey: [...KEY_KPI_DASHBOARDS],
    queryFn: ({ signal }) => listKpiDashboards(signal),
    meta: { errorPresentation: 'inline' },
  });

  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] [.workspace-editor-shell_&]:min-h-full [.workspace-editor-shell_&]:bg-[#f5f8fc]">
      <div className="min-h-full min-w-0 bg-[#f4f7fa] p-6 text-gray-900">
        <nav
          className="flex justify-start border-b border-gray-200"
          aria-label={listing('categories')}
        >
          <span className={tabClassName} aria-current="page">
            {listing('dashboards')}
          </span>

          <Link className={tabClassName} to="/$locale/reports/sheet" params={{ locale }}>
            {listing('sheets')}
          </Link>
        </nav>

        <header className="mt-8 mb-6 flex items-center justify-between gap-6 rtl:flex-row-reverse">
          <Button
            type="button"
            className="inline-flex min-h-12! items-center justify-center gap-2 rounded-lg border-0 bg-[#2647b1]! px-5! py-2! text-base font-semibold text-white! no-underline"
            onClick={onCreate}
          >
            <Plus size={16} aria-hidden />
            {listing('addDashboard')}
          </Button>

          <div className="text-end rtl:text-right">
            <h1 className="m-0 text-2xl font-semibold">{listing('dashboards')}</h1>

            <p className="mt-1 mb-0 text-base text-gray-700">{listing('description')}</p>
          </div>
        </header>

        {dashboards.isPending && <p role="status">{t('loading')}</p>}

        {dashboards.isError && (
          <div
            className="mx-auto my-4 flex max-w-168 items-center justify-between gap-4 rounded-[0.7rem] border border-[#e8caca] bg-[#fff7f7] px-4 py-3 text-[#9c3434]"
            role="alert"
          >
            <p className="m-0">{listing('unavailable')}</p>

            <Button type="button" variant="outline" onClick={() => void dashboards.refetch()}>
              {listing('retry')}
            </Button>
          </div>
        )}

        {dashboards.data?.length === 0 && (
          <div className="mx-auto my-18 grid w-[min(100%,390px)] justify-items-center gap-2.5 rounded-xl bg-transparent p-7 text-center shadow-none [&_.app-empty-illustration]:mb-1 [&_.app-empty-illustration]:w-[min(100%,260px)]">
            <EmptyStateIllustration />

            <h2 className="m-0 text-lg">{t('noDashboards')}</h2>

            <p className="m-0 text-[13px] text-gray-600">{t('createFirstDashboard')}</p>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 [@media(max-width:620px)]:grid-cols-1">
          {dashboards.data?.map((dashboard) => (
            <article className="group relative min-w-0" key={dashboard.id}>
              <button
                className="block! h-full w-full min-w-0 cursor-pointer overflow-hidden rounded-xl! border! border-gray-200! bg-white! p-0! pb-4! text-start! text-gray-900! hover:border-[#3267ed]!"
                type="button"
                onClick={() => onOpen(dashboard.id)}
              >
                <span
                  className="mx-3 mt-3 grid h-37.5 gap-2 rounded-xl bg-[#f3f5f8] p-2.5"
                  aria-hidden="true"
                >
                  <span className="flex h-8 gap-1.5 [&>i]:flex-1 [&>i]:rounded-[5px] [&>i]:border [&>i]:border-[#e1e5eb] [&>i]:bg-[linear-gradient(#fff_70%,#d7e4ff_70%)]">
                    <i />
                    <i />
                    <i />
                  </span>

                  <span className="flex min-h-0 gap-1.75">
                    <span
                      className={` ${previewPanelClassName} gap-1.25 px-2 pt-2 [&>i]:flex-1 [&>i]:rounded-t-[3px] [&>i]:bg-[#b9d8fa]`}
                    >
                      <i className="h-[45%]" />
                      <i className="h-[70%]" />
                      <i className="h-[55%]" />
                      <i className="h-[85%] bg-[#536dc3]!" />
                      <i className="h-[65%]" />
                    </span>

                    <span
                      className={` ${previewPanelClassName} relative bg-[repeating-linear-gradient(to_bottom,white_0_25%,#eef0f4_26%_27%)] after:h-[55%] after:w-[90%] after:border-b after:border-[#aebfe0] after:bg-[#dce4f6] after:content-[''] after:[clip-path:polygon(0_75%,18%_60%,30%_67%,48%_35%,62%_42%,78%_15%,90%_25%,100%_0,100%_100%,0_100%)]`}
                    />
                  </span>
                </span>

                <strong className="mx-4 mt-2.5 block text-xl font-semibold">
                  {dashboard.title}
                </strong>

                <span className="mx-4 mt-2.5 block text-xs text-gray-700">
                  {dashboard.description || t('openDashboard')}
                </span>

                <small className="mx-4 mt-2.5 block text-xs text-gray-600">
                  {t('chartCount', {
                    count: dashboard.charts.length,
                  })}
                </small>
              </button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="pointer-events-none absolute start-auto end-[0.65rem] top-[0.65rem] z-1 bg-white/92! text-[#8a4050]! opacity-0 shadow-[0_1px_5px_rgba(25,45,75,0.1)] group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100 hover:bg-[#fff0f2]! hover:text-[#b4233e]!"
                aria-label={workbook('deleteDashboardNamed', {
                  name: dashboard.title,
                })}
                onClick={() =>
                  setDeleting({
                    id: dashboard.id,
                    title: dashboard.title,
                  })
                }
              >
                <Trash2 size={15} aria-hidden />
              </Button>
            </article>
          ))}
        </div>

        <Dialog open={Boolean(deleting)} onClose={() => setDeleting(null)}>
          <header>
            <DialogTitle>
              {deleting &&
                workbook('deleteDashboardNamed', {
                  name: deleting.title,
                })}
            </DialogTitle>
          </header>

          <p>
            {deleting &&
              workbook('confirmDeleteDashboardNamed', {
                name: deleting.title,
              })}
          </p>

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
