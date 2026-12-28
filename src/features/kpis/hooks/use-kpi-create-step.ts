import { useNavigate, useParams, useSearch } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useFormState } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { getKpiDetailsFields } from '../lib/kpi-create-steps';

import type { KpiCreateDraft } from '../lib/kpi-create-types';

export function useKpiCreateStep() {
  const search = useSearch({ from: '/$locale/kpi/new/' });
  const [step, setStep] = useState<'source' | 'settings'>(search.step ?? 'source');
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [focusField, setFocusField] = useState<keyof KpiCreateDraft | null>(null);
  const advancing = useRef(false);
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const t = useTranslations('kpiCreate');
  const { control, getValues, trigger, handleSubmit, setFocus, setError, clearErrors } =
    useFormContext<KpiCreateDraft>();
  const { errors, isSubmitting } = useFormState({ control });
  const isBusy = isAdvancing || isSubmitting;

  useEffect(() => {
    if (focusField) setFocus(focusField);
  }, [focusField, setFocus, step]);

  async function onStepChange(next: 1 | 2 | 3) {
    if (advancing.current || isSubmitting || next === (step === 'source' ? 1 : 2)) return;
    advancing.current = true;
    setIsAdvancing(true);
    clearErrors('root');
    setFocusField(null);

    try {
      if (next === 1) {
        setStep('source');
        return;
      }

      if (next === 2) {
        const valid = await trigger(getKpiDetailsFields(getValues()), { shouldFocus: true });
        setStep(valid ? 'settings' : 'source');
        return;
      }

      await handleSubmit(
        async () => {
          await navigate({ to: '/$locale/kpi/new/review', params: { locale } });
        },
        (invalidFields) => {
          const sourceField = getKpiDetailsFields(getValues()).find(
            (field) => invalidFields[field],
          );
          setStep(sourceField ? 'source' : 'settings');
          const invalidField = (Object.keys(getValues()) as (keyof KpiCreateDraft)[]).find(
            (field) => invalidFields[field],
          );
          setFocusField(sourceField ?? invalidField ?? null);
        },
      )();
    } catch {
      setError('root.transition', { type: 'navigation', message: t('stepTransitionError') });
    } finally {
      advancing.current = false;
      setIsAdvancing(false);
    }
  }

  function onNext() {
    return onStepChange(step === 'source' ? 2 : 3);
  }

  function onPrevious() {
    if (isBusy || advancing.current) return;
    clearErrors('root');
    setStep('source');
  }

  function onCancel() {
    if (!isBusy && !advancing.current) {
      void navigate({ to: '/$locale/kpi', params: { locale } });
    }
  }

  return {
    step,
    isBusy,
    error: errors.root?.transition?.message,
    onNext,
    onPrevious,
    onCancel,
    onStepChange,
  };
}
