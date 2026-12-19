import { useNavigate } from '@tanstack/react-router';
import { ChartNoAxesColumnIncreasing } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { useDeleteDashboardChart } from '@/features/charts/api/chart-api';
import { PreviewCard } from '@/shared/components/molecules/PreviewCard';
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

  const {
    isPending: removePending,
    isError: removeError,
    error: removeErrorDetails,
    mutate: removeChart,
  } = useDeleteDashboardChart();

  return (
    <>
      <PreviewCard
        title={chart.title}
        description={chart.description || t('overviewHome.openSheet')}
        preview={
          <span
            className="block h-full w-full overflow-hidden rounded-md bg-[#edf8fe] p-3"
            aria-hidden="true"
          >
            <span
              className="flex h-full w-full flex-col justify-between overflow-hidden rounded-md border border-[#e5e7eb] bg-[#fff] px-2.5 py-2"
              dir="ltr"
            >
              <span className="flex h-3.5 items-center justify-end gap-2">
                <i className="h-[5px] w-10 rounded-sm bg-[#f4f7fa]" />
                <ChartNoAxesColumnIncreasing className="size-3.5 text-[#0f766e]" aria-hidden />
              </span>
              <span className="relative block h-24 w-full overflow-hidden">
                <i className="absolute inset-x-0 top-[17px] h-px bg-[#d1d5db]/38" />
                <i className="absolute inset-x-0 top-[47px] h-px bg-[#d1d5db]/38" />
                <i className="absolute inset-x-0 top-[77px] h-px bg-[#d1d5db]/38" />
                <i className="absolute inset-x-0 bottom-0 h-px bg-[#d1d5db]/78" />
                <i className="absolute bottom-px left-[5.8%] h-[31px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
                <i className="absolute bottom-px left-[19.2%] h-[52px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
                <i className="absolute bottom-px left-[32.6%] h-[40px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
                <i className="absolute bottom-px left-[46%] h-[67px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
                <i className="absolute bottom-px left-[59.4%] h-[53px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
                <i className="absolute bottom-px left-[72.8%] h-[84px] w-[7.5%] rounded-sm bg-[#0f766e]" />
                <i className="absolute bottom-px left-[86.2%] h-[66px] w-[7.5%] rounded-sm bg-[#c7e7f7]" />
              </span>
            </span>
          </span>
        }
        openLabel={t('overviewHome.openSheet')}
        deleteLabel={t('overviewHome.deleteCard')}
        deleteDisabled={removePending}
        onOpen={() =>
          void navigate({
            to: '/$locale/reports/sheet/$sheetId',
            params: { locale, sheetId: String(chart.id) },
          })
        }
        onEdit={() =>
          void navigate({
            to: '/$locale/reports/sheet/$sheetId',
            params: { locale, sheetId: String(chart.id) },
          })
        }
        onDelete={() => setDeleteOpen(true)}
      />
      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <header>
          <DialogTitle>
            {t('localWorkbook.deleteSavedChart')}: {chart.title}
          </DialogTitle>
        </header>
        <p>{t('localWorkbook.confirmDeleteSavedChart')}</p>
        {removeError && <p role="alert">{removeErrorDetails.message}</p>}
        <footer className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            disabled={removePending}
            onClick={() => removeChart(chart.id, { onSuccess: () => setDeleteOpen(false) })}
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
      </Dialog>
    </>
  );
}
