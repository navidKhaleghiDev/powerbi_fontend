import { useTranslations } from 'use-intl';

import { useKpiCreateStep } from '@/features/kpis/hooks/use-kpi-create-step';
import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiDataSourceStep } from '@/features/kpis/organisms/KpiDataTargetSteps';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

export function KpiCreatePage() {
  const t = useTranslations('kpiCreate');
  const { step, isBusy, error, onNext, onPrevious, onCancel } = useKpiCreateStep();

  return (
    <form
      noValidate
      aria-label={t('createTitle')}
      aria-busy={isBusy}
      className="h-full min-h-0"
      onSubmit={(event) => {
        event.preventDefault();
        void onNext();
      }}
    >
      <KpiIndicatorLayout current={step === 'source' ? 2 : 3} title={t('createTitle')}>
        <ContentLayout.MainContent
          description={step === 'source' ? undefined : t('settingsStepDescription')}
          className="min-h-0 lg:col-start-1 lg:row-start-2 lg:h-full lg:overflow-hidden"
        >
          <ContentLayout.MainContent.Body className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
            <div className="grid gap-4">
              {error && (
                <p role="alert" className="text-sm text-text-danger">
                  {error}
                </p>
              )}
              <KpiDataSourceStep step={step} />
            </div>
          </ContentLayout.MainContent.Body>
        </ContentLayout.MainContent>
        <ContentLayout.Footer className="sticky bottom-0 z-20 order-last lg:row-start-3">
          <KpiCreationFooter
            variant="indicator"
            isFirstStep={false}
            isLastStep={false}
            isSubmitting={isBusy}
            onPrevious={onPrevious}
            onCancel={onCancel}
          />
        </ContentLayout.Footer>
      </KpiIndicatorLayout>
    </form>
  );
}
