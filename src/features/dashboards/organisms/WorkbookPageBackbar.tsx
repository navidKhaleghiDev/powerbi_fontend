import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Save } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

import caretRight from '../assets/caret-right.svg';
import downloadSimple from '../assets/download-simple.svg';
import { useDashboardExport } from '../lib/use-dashboard-export';

import './workbook-page-backbar.css';

import type { KpiDashboard } from '@/features/kpis/api/kpi-api';

interface WorkbookPageBackbarProps {
  routePath: string;
  savedDashboard?: Pick<KpiDashboard, 'id' | 'title' | 'description'>;
  dashboardSaveMessage: string;
  dashboardEditing: boolean;
  onSaveLayout: () => void;
}

export function WorkbookPageBackbar({
  routePath,
  savedDashboard,
  dashboardSaveMessage,
  dashboardEditing,
  onSaveLayout,
}: WorkbookPageBackbarProps) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = useTranslations('localWorkbook');
  const download = useDashboardExport();
  const goBack = () => {
    const to = routePath.startsWith('/datasource/semantic-layer/')
      ? '/$locale/datasource/semantic-layer'
      : routePath.startsWith('/datasource/mart/')
        ? '/$locale/datasource/mart'
        : routePath.startsWith('/datasource')
          ? '/$locale'
          : routePath.startsWith('/reports/sheet')
            ? '/$locale/reports/sheet'
            : '/$locale/reports/dashboard';
    void navigate({ to, params: { locale } });
  };

  if (!savedDashboard) {
    return (
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-[#dce5ef] bg-white px-5 max-[620px]:py-2">
        <Button type="button" variant="ghost" onClick={goBack}>
          <ArrowLeft size={18} className="rtl:-scale-x-100" aria-hidden />
          {t('previewBack')}
        </Button>
      </div>
    );
  }

  return (
    <header className="nb-dashboard-preview-header flex shrink-0 items-start gap-4 border border-(--surface-raised) bg-(--surface-default) px-8 pt-6 pb-4 [font-family:DashboardPreviewKalameh,Kalameh,Tahoma,sans-serif] max-sm:flex-wrap max-sm:px-4 max-sm:py-4">
      <div className="flex min-w-0 flex-1 items-start gap-3 max-sm:basis-full">
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          className="size-10! rounded! bg-transparent! p-0! text-(--text-secondary)! hover:bg-(--surface-raised)!"
          aria-label={t('back')}
          title={t('back')}
          onClick={goBack}
        >
          <span className="flex size-6 items-center justify-center ltr:-scale-x-100" aria-hidden>
            <img src={caretRight} alt="" />
          </span>
        </Button>
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-start leading-[1.4]">
          <h1
            dir={locale === 'fa' ? 'rtl' : 'ltr'}
            className="m-0 text-xl font-semibold wrap-anywhere text-(--text-primary)"
          >
            {savedDashboard.title}
          </h1>
          <p dir="auto" className="text-sm wrap-anywhere text-(--text-secondary)">
            {savedDashboard.description || t('previewSubtitle')}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 max-sm:ms-auto">
        {dashboardSaveMessage && (
          <span role="status" className="max-w-96 text-xs text-(--text-secondary)">
            {dashboardSaveMessage}
          </span>
        )}
        {!dashboardEditing && (
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="size-10! rounded! bg-transparent! p-0! text-(--text-primary)! hover:bg-(--surface-raised)!"
            aria-label={t('previewExport')}
            title={t('previewExport')}
            onClick={() => download(savedDashboard.id)}
          >
            <img src={downloadSimple} alt="" aria-hidden />
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="h-10! min-w-22.5 rounded! border-(--app-accent-hover)! bg-(--surface-default)! px-5! py-2! font-semibold! text-(--nb-accent)! shadow-none! hover:bg-(--surface-raised)!"
          onClick={
            dashboardEditing
              ? onSaveLayout
              : () =>
                  void navigate({
                    to: '/$locale/reports/dashboard/new',
                    params: { locale },
                    search: { dashboardId: savedDashboard.id },
                  })
          }
        >
          {dashboardEditing && <Save size={16} aria-hidden />}
          {t(dashboardEditing ? 'previewSaveLayout' : 'previewEdit')}
        </Button>
      </div>
    </header>
  );
}
