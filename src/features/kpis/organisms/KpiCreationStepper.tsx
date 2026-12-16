import { Check } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { KPI_CREATION_STEPS, type KpiCreationStep } from '../lib/types';

interface KpiCreationStepperProps {
  activeStep: KpiCreationStep;
}

export function KpiCreationStepper({ activeStep }: KpiCreationStepperProps) {
  const activeIndex = KPI_CREATION_STEPS.indexOf(activeStep);
  const t = useTranslations('createKpi.steps');

  return (
    <ol className="flex w-full items-start px-5 py-4">
      {KPI_CREATION_STEPS.map((step, index) => {
        const isActive = index === activeIndex;
        const isCompleted = index < activeIndex;
        const isReached = index <= activeIndex;

        return (
          <li
            key={step}
            aria-current={isActive ? 'step' : undefined}
            className="flex min-w-0 flex-1 items-start last:flex-none"
          >
            <div className="flex flex-col items-center gap-2">
              <div
                className={`flex size-7 shrink-0 items-center justify-center rounded-full border ${
                  isReached
                    ? 'border-border-brand bg-action-brand-default text-text-on-brand'
                    : 'border-border-default bg-surface-default'
                } `}
              >
                {isReached ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <span className="size-2 rounded-full bg-icon-tertiary" />
                )}
              </div>

              <span
                className={`text-center text-xs ${
                  isActive ? 'font-semibold text-text-primary' : 'text-text-tertiary'
                } `}
              >
                {t(step)}
              </span>
            </div>

            {index < KPI_CREATION_STEPS.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-3 mt-3.5 h-px flex-1 ${
                  isCompleted ? 'bg-action-brand-default' : 'bg-divider-default'
                } `}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
