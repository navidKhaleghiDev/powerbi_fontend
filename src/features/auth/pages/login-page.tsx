import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { BackgroundRippleEffect } from '@/components/ui/background-ripple-effect';
import { login } from '@/features/auth/api/auth-api';
import { createLoginSchema, type LoginValues } from '@/features/auth/lib/login-schema';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';
import { ControlledInput } from '@/shared/ui/atoms/input/controlled-input';
import { ControlledPasswordInput } from '@/shared/ui/atoms/password-input/controlled-password-input';
import { Typography } from '@/shared/ui/atoms/typography/typography';

const descriptionSteps = ['description', 'loop.dataFlows', 'loop.dashboards', 'loop.kpis'] as const;

export const LoginPage = () => {
  const [descriptionIndex, setDescriptionIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    updatePreference();
    preference.addEventListener('change', updatePreference);
    return () => preference.removeEventListener('change', updatePreference);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    const interval = window.setInterval(
      () => setDescriptionIndex((current) => (current + 1) % descriptionSteps.length),
      3600,
    );
    return () => window.clearInterval(interval);
  }, [reducedMotion]);

  const t = useTranslations('login');
  const locale = useLocale();
  const navigate = useNavigate();
  const loginMutation = useMutation({ mutationFn: login });
  const {
    control,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(createLoginSchema(t('required'))),
    defaultValues: { username: '', password: '' },
  });

  return (
    <main
      id="workspace-content"
      className="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-[radial-gradient(ellipse_55%_50%_at_50%_45%,#242427_0%,#141416_55%,#0b0b0c_100%)] px-5 py-8 text-[#f5f5f5] [color-scheme:dark] max-sm:p-[18px]"
    >
      <BackgroundRippleEffect />
      <section
        className="relative z-10 w-full max-w-[620px] border-0 bg-transparent p-[clamp(28px,5vw,44px)] shadow-none max-sm:px-[22px] max-sm:py-7"
        aria-labelledby="login-title"
        dir={locale === 'fa' ? 'rtl' : 'ltr'}
      >
        <div className="w-full text-center">
          <header className="mb-8">
            <Typography
              as="h1"
              variant={null}
              id="login-title"
              className="m-0 !text-[clamp(34px,5.5vw,52px)] !leading-[1.3] !font-bold !tracking-[-0.03em] whitespace-nowrap text-white"
            >
              {t('welcome')}
            </Typography>
            <p className="sr-only">{t('description')}</p>
            <div
              className="mt-2 grid min-h-[94px] items-start justify-items-center overflow-hidden text-sm leading-[1.7] font-medium text-[#d4d4d8]"
              aria-hidden="true"
            >
              <span
                key={`${locale}-${descriptionIndex}`}
                className="block w-full max-w-[500px] [text-wrap:balance]"
              >
                {t(descriptionSteps[descriptionIndex])}
              </span>
            </div>
          </header>
          <form
            className="mx-auto grid w-full max-w-[400px] gap-5"
            aria-busy={isSubmitting}
            noValidate
            onSubmit={handleSubmit(async ({ username, password }) => {
              try {
                await loginMutation.mutateAsync({ username, password });
              } catch {
                // The shared mutation cache displays the API error in a toast.
                return;
              }
              reset();
              toast.success(t('loginSuccess'));
              await navigate({ to: '/$locale', params: { locale } });
            })}
          >
            <div className="grid gap-2 [&_[data-slot=input-field]]:gap-2 [&_[data-slot=input-field]]:text-xs [&_[data-slot=input-field]>label]:text-start [&_[data-slot=input-field]>label]:text-[13px] [&_[data-slot=input-field]>label]:font-semibold [&_[data-slot=input-field]>label]:text-[#e4e4e7]">
              <ControlledInput
                id="login-username"
                label={t('username')}
                error={errors.username?.message}
                control={control}
                name="username"
                autoComplete="username"
                disabled={isSubmitting}
                spellCheck={false}
                autoCapitalize="none"
                className="!h-[46px] !w-full !min-w-0 !rounded-[var(--workspace-radius-card)] !border-[#4b4b50] !bg-[#202023] !px-[14px] !py-0 !text-center !text-sm !text-[#f5f5f5] !shadow-none placeholder:!text-[#99999f] focus-visible:!border-[#e4e4e7] focus-visible:!ring-[3px] focus-visible:!ring-[rgb(212_212_216/18%)] forced-colors:!border-[CanvasText] forced-colors:!bg-[Canvas] forced-colors:!text-[CanvasText] pointer-coarse:!text-base"
              />
            </div>
            <div className="grid gap-2 [&_[data-slot=input-control]>button]:!absolute [&_[data-slot=input-control]>button]:!end-1.5 [&_[data-slot=input-control]>button]:!top-1.5 [&_[data-slot=input-control]>button]:!grid [&_[data-slot=input-control]>button]:!size-[34px] [&_[data-slot=input-control]>button]:!place-items-center [&_[data-slot=input-control]>button]:!rounded-[var(--workspace-radius-card)] [&_[data-slot=input-control]>button]:!bg-transparent [&_[data-slot=input-control]>button]:!text-[#b6b6ba] [&_[data-slot=input-control]>button_svg]:!size-4 [&_[data-slot=input-control]>button:hover]:!bg-[#303034] [&_[data-slot=input-control]>button:hover]:!text-white [&_[data-slot=input-field]]:gap-2 [&_[data-slot=input-field]]:text-xs [&_[data-slot=input-field]>label]:text-start [&_[data-slot=input-field]>label]:text-[13px] [&_[data-slot=input-field]>label]:font-semibold [&_[data-slot=input-field]>label]:text-[#e4e4e7]">
              <ControlledPasswordInput
                id="login-password"
                label={t('password')}
                error={errors.password?.message}
                control={control}
                name="password"
                onValueChange={() => clearErrors('password')}
                autoComplete="current-password"
                disabled={isSubmitting}
                showPasswordLabel={t('showPassword')}
                hidePasswordLabel={t('hidePassword')}
                className="!h-[46px] !w-full !min-w-0 !rounded-[var(--workspace-radius-card)] !border-[#4b4b50] !bg-[#202023] !py-0 !ps-[14px] !pe-12 !text-center !text-sm !text-[#f5f5f5] !shadow-none placeholder:!text-[#99999f] focus-visible:!border-[#e4e4e7] focus-visible:!ring-[3px] focus-visible:!ring-[rgb(212_212_216/18%)] forced-colors:!border-[CanvasText] forced-colors:!bg-[Canvas] forced-colors:!text-[CanvasText] pointer-coarse:!text-base"
              />
            </div>
            <Button
              className="mt-[5px] !flex !h-[46px] !items-center !justify-center !gap-[9px] !rounded-[var(--workspace-radius-card)] !border !border-[#d4d4d8] !bg-[#d4d4d8] !text-sm !font-bold !text-[#171719] hover:!bg-[#e4e4e7] disabled:!cursor-wait disabled:!opacity-75 forced-colors:!border-[CanvasText] forced-colors:!bg-[Canvas] forced-colors:!text-[CanvasText]"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <LoaderCircle
                  className="animate-spin motion-reduce:animate-none"
                  size={18}
                  aria-hidden="true"
                />
              )}
              <span>{isSubmitting ? t('submitting') : t('submit')}</span>
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
};
