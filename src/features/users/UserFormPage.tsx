import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft, ShieldCheck, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import { toast } from '@/shared/lib/toast';
import { ApiRequestError } from '@/shared/network/utils/normalize-error';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';

import { createUser, getUser, KEY_USERS, updateUser, type User, type UserInput } from './api';

export function UserFormPage({ userId, onClose }: { userId?: number; onClose?: () => void }) {
  const t = useTranslations('users');
  const query = useQuery({
    queryKey: [...KEY_USERS, 'detail', userId],
    queryFn: ({ signal }) => getUser(userId ?? 0, signal),
    enabled: userId !== undefined && Number.isSafeInteger(userId) && userId > 0,
    meta: { errorPresentation: 'inline' },
  });
  if (userId !== undefined && (!Number.isSafeInteger(userId) || userId < 1))
    return (
      <p role="alert" className="p-8 text-red-700">
        {t('invalidUser')}
      </p>
    );
  if (userId !== undefined && query.isPending)
    return (
      <p role="status" className="p-8 text-slate-500">
        {t('loading')}
      </p>
    );
  if (userId !== undefined && query.isError)
    return (
      <div role="alert" className="p-8 text-red-700">
        {query.error.message}{' '}
        <button type="button" className="underline" onClick={() => void query.refetch()}>
          {t('retry')}
        </button>
      </div>
    );
  return <UserForm key={userId ?? 'new'} user={query.data} onClose={onClose} />;
}
export function UserEditRoute() {
  const { userId } = useParams({ from: '/$locale/users/$userId' });
  return <UserFormPage userId={Number(userId)} />;
}
export function UserForm({ user, onClose }: { user?: User; onClose?: () => void }) {
  const [username, setUsername] = useState(user?.username ?? '');
  const [password, setPassword] = useState('');
  const [isSuperuser, setIsSuperuser] = useState(user?.is_superuser ?? false);
  const t = useTranslations('users');
  const locale = useLocale();
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: (input: UserInput) => (user ? updateUser(user.id, input) : createUser(input)),
    onSuccess: () => {
      void invalidateQueries(KEY_USERS);
      toast.success(t(user ? 'updated' : 'created'));
      if (onClose) onClose();
      else void navigate({ to: '/$locale/users', params: { locale } });
    },
  });
  const details =
    mutation.error instanceof ApiRequestError &&
    mutation.error.details &&
    typeof mutation.error.details === 'object'
      ? (mutation.error.details as Record<string, unknown>)
      : {};
  function fieldError(field: string) {
    const value = details[field];
    return Array.isArray(value) ? value.join(' ') : typeof value === 'string' ? value : '';
  }
  const inputClass =
    'mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100';
  return (
    <section className={onClose ? 'w-full' : 'mx-auto w-full max-w-4xl p-5 md:p-8'}>
      {!onClose && (
        <Link
          to="/$locale/users"
          params={{ locale }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft size={16} className={locale === 'fa' ? 'rotate-180' : ''} />
          {t('back')}
        </Link>
      )}
      <header className="mt-6 flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
          <UserRound size={23} />
        </span>
        <div>
          <p className="text-xs font-semibold text-blue-700">{t('eyebrow')}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-950">
            {t(user ? 'editTitle' : 'createTitle')}
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {t(user ? 'editDescription' : 'createDescription')}
          </p>
        </div>
      </header>
      <form
        className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const input: UserInput = {};
          if (!user || username.trim() !== user.username) input.username = username.trim();
          if (password) input.password = password;
          if (!user || isSuperuser !== user.is_superuser) input.is_superuser = isSuperuser;
          if (user && !Object.keys(input).length) {
            if (onClose) onClose();
            else void navigate({ to: '/$locale/users', params: { locale } });
            return;
          }
          mutation.mutate(input);
        }}
      >
        <div className="border-b border-slate-100 px-6 py-5">
          <h2 className="font-semibold text-slate-900">{t('accountDetails')}</h2>
          <p className="mt-1 text-sm text-slate-500">{t('accountHelp')}</p>
        </div>
        <div className="grid gap-6 p-6">
          <label className="block text-sm font-semibold text-slate-700">
            {t('username')} <span className="text-red-600">*</span>
            <Input
              className={inputClass}
              required
              maxLength={150}
              autoComplete="off"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              aria-invalid={Boolean(fieldError('username'))}
              aria-describedby={fieldError('username') ? 'userformpage-username-error' : undefined}
            />
            <FieldError id="userformpage-username-error" className="mt-1">
              {fieldError('username')}
            </FieldError>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            {t('password')} {!user && <span className="text-red-600">*</span>}
            <Input
              type="password"
              className={inputClass}
              required={!user}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldError('password'))}
              aria-describedby={fieldError('password') ? 'userformpage-password-error' : undefined}
            />
            <span className="mt-2 block text-xs font-normal text-slate-500">
              {t(user ? 'passwordEditHelp' : 'passwordHelp')}
            </span>
            <FieldError id="userformpage-password-error" className="mt-1">
              {fieldError('password')}
            </FieldError>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={isSuperuser}
              onChange={(e) => setIsSuperuser(e.target.checked)}
              className="mt-1 size-4 accent-blue-700"
            />
            <span className="flex-1">
              <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <ShieldCheck size={17} className="text-blue-700" />
                {t('admin')}
              </span>
              <span className="mt-1 block text-xs leading-5 text-slate-600">{t('adminHelp')}</span>
            </span>
          </label>
          {mutation.isError && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {mutation.error.message}
            </p>
          )}
        </div>
        <footer className="flex flex-wrap justify-end gap-3 border-t border-slate-100 bg-slate-50/60 px-6 py-4">
          <button
            type="button"
            onClick={() =>
              onClose ? onClose() : void navigate({ to: '/$locale/users', params: { locale } })
            }
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
          >
            {t('cancel')}
          </button>
          <button
            type="submit"
            disabled={mutation.isPending || !username.trim()}
            className="rounded-lg bg-[#2647b1] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1c3998] disabled:opacity-50"
          >
            {mutation.isPending ? t('saving') : t(user ? 'save' : 'create')}
          </button>
        </footer>
      </form>
    </section>
  );
}
