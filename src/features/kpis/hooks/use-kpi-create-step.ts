import { useNavigate, useParams } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useFormContext, useFormState } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { getKpiSourceFields } from '../lib/kpi-create-steps';

import type { KpiCreateDraft } from '../lib/kpi-create-types';

export function useKpiCreateStep() {
  const [step, setStep] = useState<'source' | 'settings'>('source');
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

  async function onNext() {
    if (advancing.current || isSubmitting) return;
    advancing.current = true;
    setIsAdvancing(true);
    clearErrors('root');
    setFocusField(null);

    try {
      if (step === 'source') {
        const valid = await trigger(getKpiSourceFields(getValues()), { shouldFocus: true });
        if (valid) setStep('settings');
        return;
      }

      await handleSubmit(
        async () => {
          await navigate({ to: '/$locale/kpi/new/review', params: { locale } });
        },
        async (invalidFields) => {
          if (invalidFields.name) {
            await navigate({ to: '/$locale/kpi/new', params: { locale } });
            return;
          }

          const sourceField = getKpiSourceFields(getValues()).find((field) => invalidFields[field]);
          if (sourceField) {
            setStep('source');
            setFocusField(sourceField);
          }
        },
      )();
    } catch {
      setError('root.transition', { type: 'navigation', message: t('stepTransitionError') });
    } finally {
      advancing.current = false;
      setIsAdvancing(false);
    }
  }

  function onPrevious() {
    if (isBusy || advancing.current) return;
    clearErrors('root');
    if (step === 'source') void navigate({ to: '/$locale/kpi/new', params: { locale } });
    else setStep('source');
  }

  function onCancel() {
    if (!isBusy && !advancing.current) {
      void navigate({ to: '/$locale/kpi', params: { locale } });
    }
  }

  return { step, isBusy, error: errors.root?.transition?.message, onNext, onPrevious, onCancel };
}
