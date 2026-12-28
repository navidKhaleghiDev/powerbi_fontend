import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'use-intl';

import { KPI_CREATION_STEPS, type KpiCreationStep } from '../lib/types';

interface KpiCreationStepperProps {
  activeStep?: KpiCreationStep;
  current?: 1 | 2 | 3;
  onStepChange?: (step: 1 | 2 | 3) => void;
  isBusy?: boolean;
}

export function KpiCreationStepper({
  activeStep,
  current,
  onStepChange,
  isBusy,
}: KpiCreationStepperProps) {
  const locale = useLocale();
  const t = useTranslations('createKpi.steps');
  const indicatorT = useTranslations('kpiCreate');
  const steps = current ? (['details', 'settings', 'review'] as const) : KPI_CREATION_STEPS;
  const activeIndex = current
    ? current - 1
    : KPI_CREATION_STEPS.indexOf(activeStep ?? 'information');

  return (
    <ol
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      className="flex w-full items-start px-4 py-3.5 sm:px-5"
      aria-label={current ? indicatorT('progress') : undefined}
    >
      {steps.map((step, index) => {
        const isActive = index === activeIndex;
        const isCompleted = index < activeIndex;
        const isReached = index <= activeIndex;
        const stepContent = (
          <>
            <div
              className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                isReached
                  ? 'border-border-brand bg-action-brand-default text-text-on-brand'
                  : 'border-border-default bg-surface-default text-icon-secondary'
              } `}
            >
              {isReached ? (
                <Check size={12} strokeWidth={2.5} aria-hidden="true" />
              ) : (
                <span className="size-1.5 rounded-full bg-icon-secondary" />
              )}
            </div>

            <span
              className={`max-w-28 text-center text-[10px] leading-4 ${
                isActive ? 'font-semibold text-text-primary' : 'text-text-tertiary'
              } `}
            >
              {current
                ? indicatorT(
                    step === 'details'
                      ? 'stepDetailsSourceMeasure'
                      : step === 'settings'
                        ? 'stepSettings'
                        : 'stepReview',
                  )
                : t(step as KpiCreationStep)}
            </span>
          </>
        );

        return (
          <li
            key={step}
            aria-current={isActive ? 'step' : undefined}
            className="flex min-w-0 flex-1 items-start last:flex-none"
          >
            {onStepChange && current ? (
              <button
                type="button"
                aria-current={isActive ? 'step' : undefined}
                disabled={isBusy}
                onClick={() => onStepChange(index === 0 ? 1 : index === 1 ? 2 : 3)}
                className="flex shrink-0 flex-col items-center gap-1 rounded-md outline-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-brand disabled:cursor-wait disabled:opacity-50"
              >
                {stepContent}
              </button>
            ) : (
              <div className="flex shrink-0 flex-col items-center gap-1">{stepContent}</div>
            )}

            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={`mx-3 mt-2.5 h-px flex-1 ${isCompleted ? 'bg-action-brand-default' : 'bg-divider-default'} `}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
