import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

interface KpiCreationFooterProps {
  isFirstStep: boolean;
  isLastStep: boolean;
  isSubmitting: boolean;
  isSubmitDisabled?: boolean;
  onNext?: () => void;
  onPrevious?: () => void;
  onCancel: () => void;
  onSubmit?: () => void;
  variant?: 'legacy' | 'indicator';
}

const SECONDARY_BUTTON_CLASS_NAME =
  'inline-flex min-h-10 items-center justify-center rounded-md border border-button-secondary-border-default px-5 text-sm font-medium text-button-secondary-text-default transition-colors hover:bg-button-secondary-bg-hover';

const PRIMARY_BUTTON_CLASS_NAME =
  'inline-flex min-h-10 items-center justify-center rounded-md bg-button-primary-bg-default px-5 text-sm font-medium text-button-primary-text-default transition-colors hover:bg-button-primary-bg-hover disabled:bg-button-primary-bg-disabled disabled:text-button-primary-text-disabled';

export function KpiCreationFooter({
  isFirstStep,
  isLastStep,
  isSubmitting = false,
  isSubmitDisabled = false,
  onNext,
  onPrevious,
  onCancel,
  onSubmit,
  variant = 'legacy',
}: KpiCreationFooterProps) {
  const t = useTranslations('createKpi.actions');
  const indicatorT = useTranslations('kpiCreate');

  if (variant === 'indicator') {
    return (
      <footer
        dir="ltr"
        className="mt-auto flex shrink-0 flex-wrap items-center justify-start gap-3 rounded-lg border border-border-subtle bg-surface-default px-5 py-3"
      >
        <Button
          type={(isLastStep ? !onSubmit : !onNext) ? 'submit' : 'button'}
          disabled={isSubmitting || (isLastStep && isSubmitDisabled)}
          onClick={isLastStep ? onSubmit : onNext}
          className={PRIMARY_BUTTON_CLASS_NAME}
        >
          {isSubmitting
            ? t('submitting')
            : isLastStep
              ? indicatorT('createIndicator')
              : isFirstStep
                ? indicatorT('continue')
                : indicatorT('continue')}
        </Button>
        {!isFirstStep && onPrevious && (
          <Button
            type="button"
            variant="outline"
            onClick={onPrevious}
            disabled={isSubmitting}
            className={SECONDARY_BUTTON_CLASS_NAME}
          >
            {indicatorT('back')}
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isSubmitting}
          className={SECONDARY_BUTTON_CLASS_NAME}
        >
          {indicatorT('cancel')}
        </Button>
      </footer>
    );
  }

  return (
    <footer className="sticky bottom-3 z-30 mt-auto flex shrink-0 flex-wrap items-center justify-end gap-3 rounded-xl border border-border-subtle bg-surface-default px-4 py-3 shadow-sm sm:px-6 sm:py-4">
      <Button
        type="button"
        onClick={onCancel}
        disabled={isSubmitting}
        className={SECONDARY_BUTTON_CLASS_NAME}
      >
        {t('cancel')}
      </Button>

      {!isFirstStep && (
        <button
          type="button"
          onClick={onPrevious}
          disabled={isSubmitting}
          className={SECONDARY_BUTTON_CLASS_NAME}
        >
          {t('previous')}
        </button>
      )}

      {isLastStep ? (
        <button
          type={onSubmit ? 'button' : 'submit'}
          disabled={isSubmitting || isSubmitDisabled}
          onClick={onSubmit}
          className={PRIMARY_BUTTON_CLASS_NAME}
        >
          {isSubmitting ? t('submitting') : t('submit')}
        </button>
      ) : (
        <button type="button" onClick={onNext} className={PRIMARY_BUTTON_CLASS_NAME}>
          {t('next')}
        </button>
      )}
    </footer>
  );
}
