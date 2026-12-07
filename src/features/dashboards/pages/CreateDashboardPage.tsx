import { Link, useNavigate } from '@tanstack/react-router';
import { useLocale, useTranslations } from 'use-intl';

import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';

export const CreateDashboardPage = () => {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  return (
    <div className="nb-workbook nb-workbook-detail-view">
      <div className="nb-workbook-backbar">
        <Link to="/$locale/reports" params={{ locale }}>
          {t('back')}
        </Link>
      </div>
      <div className="nb-workbook-body nb-workbook-dashboard-body">
        <div className="nb-workbook-content nb-dashboard-list-page">
          <h1>{t('createDashboard')}</h1>
          <CreateKpiDashboardForm
            onCancel={() => void navigate({ to: '/$locale/reports', params: { locale } })}
            onCreated={(dashboardId) =>
              void navigate({
                to: '/$locale/reports/dashboard/$dashboardId',
                params: { locale, dashboardId: String(dashboardId) },
                replace: true,
              })
            }
          />
        </div>
      </div>
    </div>
  );
};
