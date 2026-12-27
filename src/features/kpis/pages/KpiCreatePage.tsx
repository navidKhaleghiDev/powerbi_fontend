import { useNavigate, useParams } from '@tanstack/react-router';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KpiCreationFooter } from '@/features/kpis/organisms/KpiCreateionFooter';
import { KpiDataSourceStep } from '@/features/kpis/organisms/KpiDataTargetSteps';
import { KpiIndicatorLayout } from '@/features/kpis/organisms/KpiIndicatorLayout';

import type { KpiCreateDraft } from '@/features/kpis/lib/kpi-create-types';

// Todo : in this page that we have for the creat of the kpi we should have use the ContentLyout compoent that is compound use that in here

export function KpiCreatePage() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const t = useTranslations('kpiCreate');
  const [step, setStep] = useState<0 | 1>(0);
  const { handleSubmit, trigger, getValues } = useFormContext<KpiCreateDraft>();

  return (
    <KpiIndicatorLayout
      current={step === 0 ? 2 : 3}
      title={t('createTitle')}
      description={step === 0 ? undefined : t('settingsStepDescription')}
      footer={
        <KpiCreationFooter
          variant="indicator"
          isFirstStep={false}
          isLastStep={false}
          isSubmitting={false}
          onPrevious={() => {
            if (step === 0) void navigate({ to: '/$locale/kpi/new', params: { locale } });
            else setStep(0);
          }}
          onCancel={() => void navigate({ to: '/$locale/kpi', params: { locale } })}
          onNext={() => {
            if (step === 0) {
              const source = getValues('sourceType') === 'semantic' ? 'sourceId' : 'tableName';
              const measure =
                getValues('measureMode') === 'custom'
                  ? (['customMeasureId'] as const)
                  : (['measure', 'otherField'] as const);
              void trigger([source, ...measure], { shouldFocus: true }).then((valid) => {
                if (valid) setStep(1);
              });
            } else {
              void handleSubmit(() => {
                void navigate({ to: '/$locale/kpi/new/review', params: { locale } });
              })();
            }
          }}
        />
      }
    >
      <div className="grid gap-4">
        <KpiDataSourceStep step={step === 0 ? 'source' : 'settings'} />
      </div>
    </KpiIndicatorLayout>
  );
}
