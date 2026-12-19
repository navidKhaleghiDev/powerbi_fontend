import { createFileRoute, useNavigate, useParams } from '@tanstack/react-router';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { KpiIndicatorInformationStep } from '@/features/kpis/organisms/KpiInformation';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

export const Route = createFileRoute('/$locale/kpi/new/')({
  component: IndicatorInformation,
});

// Route files export the route and its component together.
// eslint-disable-next-line react-refresh/only-export-components
function IndicatorInformation() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const t = useTranslations('kpiCreate');
  const { trigger } = useFormContext<KpiCreateDraft>();

  return (
    <KpiIndicatorLayout
      current={1}
      title={t('createTitle')}
      description={t('detailsDescription')}
      footer={
        <KpiCreationFooter
          variant="indicator"
          isFirstStep
          isLastStep={false}
          isSubmitting={false}
          onCancel={() => void navigate({ to: '/$locale/kpi', params: { locale } })}
          onNext={() => {
            void trigger('name', { shouldFocus: true }).then((valid) => {
              if (valid) void navigate({ to: '/$locale/kpi/new/data', params: { locale } });
            });
          }}
        />
      }
    >
      <KpiIndicatorInformationStep />
    </KpiIndicatorLayout>
  );
}
