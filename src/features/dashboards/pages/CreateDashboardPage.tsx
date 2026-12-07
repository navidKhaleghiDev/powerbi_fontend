import { Link, useNavigate } from '@tanstack/react-router';
import { useTranslations } from 'use-intl';

import { CreateKpiDashboardForm } from '@/features/kpis/organisms/CreateKpiDashboardForm';

export const CreateDashboardPage = () => {
  const t = useTranslations('localWorkbook');
  const navigate = useNavigate();
  return (
    <div className="nb-workbook nb-workbook-detail-view">
      <div className="nb-workbook-backbar">
        <Link to="/reports">{t('back')}</Link>
      </div>
      <div className="nb-workbook-body nb-workbook-dashboard-body">
        <div className="nb-workbook-content nb-dashboard-list-page">
          <h1>{t('createDashboard')}</h1>
          <CreateKpiDashboardForm
            onCancel={() => void navigate({ to: '/reports' })}
            onCreated={(dashboardId) =>
              void navigate({
                to: '/reports/dashboard/$dashboardId',
                params: { dashboardId: String(dashboardId) },
                replace: true,
              })
            }
          />
        </div>
      </div>
    </div>
  );
};
