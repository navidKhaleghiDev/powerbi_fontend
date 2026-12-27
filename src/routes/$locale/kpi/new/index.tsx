import { createFileRoute, useNavigate, useParams } from '@tanstack/react-router';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { KpiIndicatorInformationStep } from '@/features/kpis/organisms/KpiInformation';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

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
      <ContentLayout.MainContent
        description={t('detailsDescription')}
        className="min-h-0 lg:col-start-1 lg:row-start-2 lg:h-full lg:overflow-hidden"
      >
        <ContentLayout.MainContent.Body className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
          <KpiIndicatorInformationStep />
        </ContentLayout.MainContent.Body>
      </ContentLayout.MainContent>
    </KpiIndicatorLayout>
  );
}
