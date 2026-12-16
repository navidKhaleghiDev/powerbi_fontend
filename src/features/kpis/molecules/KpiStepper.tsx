import { useTranslations } from 'use-intl';

const steps = ['details', 'data', 'review'] as const;

export function KpiStepper({ current }: { current: number }) {
  const t = useTranslations('kpiCreate');

  return (
    <ol className="mb-6 flex flex-wrap items-center gap-2 sm:gap-3" aria-label={t('progress')}>
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const state =
          stepNumber < current ? 'complete' : stepNumber === current ? 'current' : 'upcoming';
        return (
          <li key={step} className="flex items-center gap-2">
            <span
              className={[
                'grid size-7 place-items-center rounded-full text-xs font-semibold',
                state === 'complete' && 'bg-[var(--icon-info)] text-[var(--text-on-brand)]',
                state === 'current' &&
                  'border border-[var(--icon-info)] bg-[var(--surface-default)] text-[var(--icon-info)]',
                state === 'upcoming' &&
                  'border border-[var(--border-default)] bg-[var(--surface-default)] text-[var(--text-tertiary)]',
              ].join(' ')}
              aria-hidden="true"
            >
              {stepNumber < current ? '✓' : stepNumber}
            </span>
            <span
              className={
                state === 'upcoming'
                  ? 'text-sm text-[var(--text-tertiary)]'
                  : 'text-sm font-medium text-[var(--text-primary)]'
              }
            >
              {t(`step${step[0].toUpperCase()}${step.slice(1)}`)}
            </span>
            {index < steps.length - 1 && (
              <span
                className="hidden h-px w-8 bg-[var(--border-default)] sm:block"
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
