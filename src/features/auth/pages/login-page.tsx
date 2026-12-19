import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from '@tanstack/react-router';
import { LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { usePostLogin } from '@/features/auth/api/login-api';
import { LoginBackground } from '@/features/auth/components/login-background';
import { createLoginSchema, type LoginValues } from '@/features/auth/lib/login-schema';
import { toast } from '@/shared/lib/toast';
import { cn } from '@/shared/lib/utils';
import { Button } from '@/shared/ui/atoms/button/button';
import { ControlledInput } from '@/shared/ui/atoms/input/controlled-input';
import { ControlledPasswordInput } from '@/shared/ui/atoms/password-input/controlled-password-input';
import { Typography } from '@/shared/ui/atoms/typography/typography';

export function LoginPage() {
  const [dark, setDark] = useState(false);
  const t = useTranslations('login');
  const locale = useLocale();
  const navigate = useNavigate();
  const { mutate, isPending } = usePostLogin();

  const {
    control,
    handleSubmit,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(createLoginSchema(t('required'))),
    defaultValues: { username: '', password: '' },
  });

  const onSubmit = ({ username, password }: LoginValues) => {
    mutate(
      { username, password },
      {
        onSuccess: () => {
          reset();
          toast.success(t('loginSuccess'));
          void navigate({ to: '/$locale', params: { locale } });
        },
      },
    );
  };

  const inputStyle = dark
    ? 'scheme-dark border-border-strong! bg-surface-subtle! text-text-primary! focus-visible:border-border-brand!'
    : 'border-[#d1d9e6]! bg-white! text-[#172033]! scheme-light placeholder:text-[#8b98aa]! focus-visible:border-[#3156bf]! focus-visible:ring-[#3156bf]/18!';

  return (
    <main
      dir={locale === 'fa' ? 'rtl' : 'ltr'}
      className={cn(
        'login-page relative isolate flex min-h-svh items-center justify-center px-4 py-16',
        dark ? 'dark bg-surface-raised text-text-primary' : 'bg-[#f7f9fc] text-[#172033]',
      )}
    >
      <div className="w-full text-center">
        <Typography
          as="h1"
          variant={null}
          id="login-title"
          dir="ltr"
          className="mb-8 flex items-center justify-center gap-3 text-[clamp(34px,5.5vw,52px)]! leading-[1.3]! font-bold! tracking-[-0.03em]! text-inherit!"
        >
          <svg aria-hidden="true" viewBox="0 0 52 62" className="h-[0.94em] w-auto">
            <path fill="var(--app-accent)" d="M2 33 15 26V56L2 62Z" />
            <path fill="var(--chart-6)" d="M20 20 33 13V49L20 56Z" />
            <path fill="var(--action-brand-default)" d="M38 7 51 0V42L38 49Z" />
          </svg>
          {t('welcome')}
        </Typography>
        <form
          className="mx-auto grid w-full max-w-100 gap-5 text-right"
          aria-busy={isPending}
          noValidate
          onSubmit={handleSubmit(onSubmit)}
        >
          <ControlledInput
            id="login-username"
            label={t('username')}
            error={errors.username?.message}
            control={control}
            name="username"
            autoComplete="username"
            disabled={isPending}
            spellCheck={false}
            autoCapitalize="none"
            className={inputStyle}
          />

          <ControlledPasswordInput
            id="login-password"
            label={t('password')}
            error={errors.password?.message}
            control={control}
            name="password"
            onValueChange={() => clearErrors('password')}
            autoComplete="current-password"
            disabled={isPending}
            showPasswordLabel={t('showPassword')}
            hidePasswordLabel={t('hidePassword')}
            className={inputStyle}
          />
          <Button type="submit" disabled={isPending}>
            {isPending && (
              <LoaderCircle
                className="animate-spin motion-reduce:animate-none"
                size={18}
                aria-hidden="true"
              />
            )}
            <span>{isPending ? t('submitting') : t('submit')}</span>
          </Button>
        </form>
      </div>
      <LoginBackground dark={dark} onToggleTheme={() => setDark((value) => !value)} />
    </main>
  );
}
