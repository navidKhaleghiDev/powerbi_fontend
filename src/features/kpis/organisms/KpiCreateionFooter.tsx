import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';

interface KpiCreationFooterProps {
  isFirstStep: boolean;
  isLastStep: boolean;
  isSubmitting: boolean;
  onNext: () => void;
  onPrevious: () => void;
  onCancel: () => void;
}

const SECONDARY_BUTTON_CLASS_NAME =
  'inline-flex min-h-10 items-center justify-center rounded-md border border-button-secondary-border-default px-5 text-sm font-medium text-button-secondary-text-default transition-colors hover:bg-button-secondary-bg-hover';

const PRIMARY_BUTTON_CLASS_NAME =
  'inline-flex min-h-10 items-center justify-center rounded-md bg-button-primary-bg-default px-5 text-sm font-medium text-button-primary-text-default transition-colors hover:bg-button-primary-bg-hover disabled:bg-button-primary-bg-disabled disabled:text-button-primary-text-disabled';

export function KpiCreationFooter({
  isFirstStep,
  isLastStep,
  isSubmitting = false,
  onNext,
  onPrevious,
  onCancel,
}: KpiCreationFooterProps) {
  const t = useTranslations('createKpi.actions');

  return (
    <footer className="sticky bottom-3 z-30 mt-auto flex flex-wrap items-center justify-end gap-3 rounded-xl border border-border-subtle bg-surface-default px-4 py-3 shadow-sm sm:px-6 sm:py-4">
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
          type="submit"
          disabled={isSubmitting}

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
