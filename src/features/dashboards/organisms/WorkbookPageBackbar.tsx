import { useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ChartNoAxesCombined, Pencil, Save } from 'lucide-react';
import { useLocale } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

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

  return (
    <div
      className={`flex items-center justify-between border-b border-[#dce5ef] bg-white max-[620px]:py-2 ${
        savedDashboard
          ? 'min-h-[4.75rem] gap-4 px-[clamp(1rem,2.5vw,2rem)] max-[720px]:flex-wrap max-[720px]:py-3'
          : 'min-h-14 gap-3 px-5'
      }`}
    >
      <Button
        type="button"
        variant="ghost"
        onClick={() => {
          if (routePath.startsWith('/datasource/semantic-layer/')) {
            void navigate({ to: '/$locale/datasource/semantic-layer', params: { locale } });
          } else if (routePath.startsWith('/datasource/mart/')) {
            void navigate({ to: '/$locale/datasource/mart', params: { locale } });
          } else if (routePath.startsWith('/datasource')) {
            void navigate({ to: '/$locale', params: { locale } });
          } else if (routePath.startsWith('/reports/sheet')) {
            void navigate({ to: '/$locale/reports/sheet', params: { locale } });
          } else {
            void navigate({ to: '/$locale/reports/dashboard', params: { locale } });
          }
        }}
      >
        <ArrowLeft size={18} className="rtl:scale-x-[-1]" aria-hidden />
        {locale === 'fa' ? 'بازگشت' : 'Back'}
      </Button>
      {savedDashboard && (
        <div className="nb-workbook-dashboard-title">
          <span className="nb-workbook-dashboard-title-mark" aria-hidden="true">
            <ChartNoAxesCombined size={20} />
          </span>
          <div className="nb-workbook-dashboard-title-copy">
            <span className="nb-workbook-dashboard-eyebrow">
              {locale === 'fa' ? 'داشبورد تحلیلی' : 'Analytics dashboard'}
            </span>
            <h1 dir="auto">{savedDashboard.title}</h1>
            {savedDashboard.description && <p dir="auto">{savedDashboard.description}</p>}
          </div>
        </div>
      )}
      {savedDashboard && (
        <div className="flex flex-wrap items-center justify-end gap-2 max-[720px]:order-2 max-[720px]:flex-none">
          {dashboardSaveMessage && (
            <span role="status" className="max-w-96 text-xs text-[#52627a]">
              {dashboardSaveMessage}
            </span>
          )}
          {!dashboardEditing && (
            <Button
              type="button"
              className="nb-dashboard-edit-action"
              onClick={() =>
                void navigate({
                  to: '/$locale/reports/dashboard/new',
                  params: { locale },
                  search: { dashboardId: savedDashboard.id },
                })
              }
            >
              <Pencil size={16} aria-hidden />
              {locale === 'fa' ? 'ویرایش' : 'Edit'}
            </Button>
          )}
          {dashboardEditing && (
            <Button
              type="button"
              className="!rounded-lg !border-[#2647b1] !bg-[#2647b1] !px-3.5 !py-2 !text-white hover:!bg-[#1c3d9b] disabled:!opacity-60"
              onClick={onSaveLayout}
            >
              <Save size={16} aria-hidden />
              {locale === 'fa' ? 'ذخیره چیدمان' : 'Save layout'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
