import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

import { usePostCreateKpi } from '../lib/create-kpi';
import { mapCreateKpiRequest } from '../lib/create-kpi.mapper';
import {
  DEFAULT_KPI_FORM_VALUES,
  KPI_CREATION_STEPS,
  type CreateKpiFormValues,
  type KpiCreationStep,
} from '../lib/types';
import { KpiCreationFooter } from '../organisms/KpiCreateionFooter';
import { KpiCreationStepper } from '../organisms/KpiCreationStepper';
import { KpiInformationStep } from '../organisms/KpiInformation';
import { KpiPreviewSidebar } from '../organisms/KpiPreviewSidebar';

export function KpiDetailsPage() {
  const [activeStep, setActiveStep] = useState<KpiCreationStep>('information');

  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const t = useTranslations('createKpi');

  const methods = useForm<CreateKpiFormValues>({
    defaultValues: DEFAULT_KPI_FORM_VALUES,
    shouldUnregister: false,
  });

  const {
    isPending: createKpiPending,
    isError: createKpiError,
    mutate: createKpi,
  } = usePostCreateKpi();

  const { handleSubmit } = methods;

  const activeStepIndex = KPI_CREATION_STEPS.indexOf(activeStep);

  const isFirstStep = activeStepIndex === 0;

  const isLastStep = activeStepIndex === KPI_CREATION_STEPS.length - 1;

  const handleNext = () => {
    const nextStep = KPI_CREATION_STEPS[activeStepIndex + 1];

    if (nextStep) {
      setActiveStep(nextStep);
    }
  };

  const handlePrevious = () => {
    const previousStep = KPI_CREATION_STEPS[activeStepIndex - 1];

    if (previousStep) {
      setActiveStep(previousStep);
    }
  };

  const handleCancel = () => {
    void navigate({
      to: '/$locale/kpi',
      params: { locale },
    });
  };

  const handleFormSubmit = (values: CreateKpiFormValues) => {
    if (createKpiPending) {
      return;
    }

    if (!isLastStep) {
      handleNext();
      return;
    }

    const payload = mapCreateKpiRequest(values);

    createKpi(payload, {
      onSuccess: () => {
        void navigate({
          to: '/$locale/kpi',
          params: { locale },
        });
      },
    });
  };

  return (
    <FormProvider {...methods}>
      <form
        noValidate
        className="flex min-h-full flex-col gap-4 p-3 text-text-primary sm:p-4 lg:p-6"
        onSubmit={handleSubmit(handleFormSubmit)}
      >
        <ContentLayout className="flex-1">
          <ContentLayout.Stepper>
            <KpiCreationStepper activeStep={activeStep} />
          </ContentLayout.Stepper>

          <ContentLayout.MainContent>
            <ContentLayout.MainContent.Body className="lg:min-h-120">
              {activeStep === 'information' && <KpiInformationStep />}

              {activeStep === 'calculation' && (
                <h2 className="text-lg font-semibold">{t('steps.calculation')}</h2>
              )}

              {activeStep === 'target' && (
                <h2 className="text-lg font-semibold">{t('steps.target')}</h2>
              )}

              {activeStep === 'preview' && (
                <h2 className="text-lg font-semibold">{t('steps.preview')}</h2>
              )}
            </ContentLayout.MainContent.Body>
          </ContentLayout.MainContent>

          <KpiPreviewSidebar />
        </ContentLayout>

        {createKpiError && (
          <p role="alert" className="text-sm text-text-primary">
            {t('errors.createFailed')}
          </p>
        )}

        <KpiCreationFooter
          isFirstStep={isFirstStep}
          isLastStep={isLastStep}
          isSubmitting={createKpiPending}
          onNext={handleNext}
          onPrevious={handlePrevious}
          onCancel={handleCancel}
        />
      </form>
    </FormProvider>
  );
}
