import { useNavigate, useParams } from '@tanstack/react-router';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiDataSourceStep } from '@/features/kpis/organisms/KpiDataTargetSteps';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

export function KpiDataTargetPage() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const t = useTranslations('kpiCreate');
  const { handleSubmit } = useFormContext<KpiCreateDraft>();

  return (
    <KpiIndicatorLayout
      current={2}
      title={t('createTitle')}
      description={t('dataDescription')}
      footer={
        <KpiCreationFooter
          variant="indicator"
          isFirstStep={false}
          isLastStep={false}
          isSubmitting={false}
          onCancel={() => void navigate({ to: '/$locale/kpi', params: { locale } })}
          onNext={() => {
            void handleSubmit(() => {
              void navigate({ to: '/$locale/kpi/new/review', params: { locale } });
            })();
          }}
        />
      }
    >
      <div dir="rtl" className="grid gap-4">
        <KpiDataSourceStep />
      </div>
    </KpiIndicatorLayout>
  );
}
