import { useTranslations } from 'use-intl';

import { KpiMeasureTabs } from '@/features/kpis/components/KpiMeasureMethod';
import { useKpiCreateStep } from '@/features/kpis/hooks/use-kpi-create-step';
import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiDataSourceStep } from '@/features/kpis/organisms/KpiDataTargetSteps';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

export function KpiCreatePage() {
  const t = useTranslations('kpiCreate');
  const { step, isBusy, error, onNext, onCancel, onStepChange } = useKpiCreateStep();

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
      <KpiIndicatorLayout
        current={step === 'source' ? 1 : 2}
        title={t('createTitle')}
        onStepChange={(next) => void onStepChange(next)}
        isBusy={isBusy}
      >
        <ContentLayout.MainContent className="min-h-0 lg:col-start-1 lg:row-start-2 lg:h-full lg:overflow-hidden">
          <ContentLayout.MainContent.Body className="min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain">
            <div className="grid gap-4">
              {error && (
                <p role="alert" className="text-sm text-text-danger">
                  {error}
                </p>
              )}
              {step === 'source' && <KpiMeasureTabs />}
              <KpiDataSourceStep step={step} />
            </div>
          </ContentLayout.MainContent.Body>
        </ContentLayout.MainContent>
        <ContentLayout.Footer className="sticky bottom-0 z-20 order-last lg:row-start-3">
          <KpiCreationFooter
            variant="indicator"
            isFirstStep={step === 'source'}
            isLastStep={false}
            isSubmitting={isBusy}
            onCancel={onCancel}
          />
        </ContentLayout.Footer>
      </KpiIndicatorLayout>
    </form>
  );
}
