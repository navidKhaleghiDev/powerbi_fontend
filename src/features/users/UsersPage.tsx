import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import { KEY_USERS, listUsers } from './api';
import { UserFormPage } from './UserFormPage';

export function UsersPage() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState<number | undefined>();
  const t = useTranslations('users');
  const locale = useLocale();
  const query = useQuery({
    queryKey: [...KEY_USERS, page],
    queryFn: ({ signal }) => listUsers(page, signal),
    meta: { errorPresentation: 'inline' },
  });
  const total = Math.max(1, Math.ceil((query.data?.count ?? 0) / 20));
  const pages = Array.from(new Set([1, page - 1, page, page + 1, total]))
    .filter((n) => n > 0 && n <= total)
    .sort((a, b) => a - b);
  return (
    <section className="flex w-full flex-col gap-4 p-4 md:p-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">{t('title')}</h1>
          <p className="mt-2 text-sm text-slate-600">{t('description')}</p>
        </div>
        <Button
          type="button"
          onClick={() => {
            setUserId(undefined);
            setOpen(true);
          }}
        >
          <Plus size={16} />
          {t('create')}
        </Button>
      </header>
      {query.isPending ? (
        <p role="status">{t('loading')}</p>
      ) : query.isError ? (
        <div role="alert" className="rounded-lg bg-red-50 p-5 text-red-700">
          {query.error.message}{' '}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            {t('retry')}
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full min-w-[560px] text-start text-sm">
              <thead className="bg-gray-200 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-4 text-start">#</th>
                  <th className="px-5 py-4 text-start">{t('username')}</th>
                  <th className="px-5 py-4 text-start">
                    {locale === 'fa' ? 'سطح دسترسی' : 'Access'}
                  </th>
                  <th className="px-5 py-4 text-start">
                    <span className="sr-only">{t('edit')}</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {query.data.results.map((user, index) => (
                  <tr key={user.id} className="h-16">
                    <td className="px-5 text-slate-400">{(page - 1) * 20 + index + 1}</td>
                    <td className="px-5 font-medium text-slate-900">{user.username}</td>
                    <td className="px-5 text-slate-600">
                      {t(user.is_superuser ? 'admin' : 'standard')}
                    </td>
                    <td className="px-5 text-end">
                      <button
                        type="button"
                        onClick={() => {
                          setUserId(user.id);
                          setOpen(true);
                        }}
                        className="text-blue-700 hover:underline"
                      >
                        {t('edit')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {query.data.results.length === 0 && (
              <div className="flex flex-col items-center p-12 text-slate-500">
                <Users size={24} />
                <p className="mt-3">{t('empty')}</p>
              </div>
            )}
          </div>
          {total > 1 && (
            <nav
              aria-label={t('page', { page })}
              className="flex items-center justify-center gap-2 rounded-lg bg-gray-200 p-3 text-sm text-slate-600"
            >
              <button
                type="button"
                aria-label={t('previous')}
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
                className="grid size-9 place-items-center disabled:opacity-30"
              >
                {locale === 'fa' ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
              </button>
              {pages.map((n, i) => (
                <span key={n} className="flex items-center gap-2">
                  {i > 0 && n - pages[i - 1] > 1 && <span>…</span>}
                  <button
                    type="button"
                    aria-current={page === n ? 'page' : undefined}
                    onClick={() => setPage(n)}
                    className={
                      page === n
                        ? 'grid size-9 place-items-center rounded-full bg-teal-500 text-white'
                        : 'grid size-9 place-items-center rounded-full hover:bg-gray-300'
                    }
                  >
                    {new Intl.NumberFormat(locale).format(n)}
                  </button>
                </span>
              ))}
              <button
                type="button"
                aria-label={t('next')}
                disabled={page === total}
                onClick={() => setPage(page + 1)}
                className="grid size-9 place-items-center disabled:opacity-30"
              >
                {locale === 'fa' ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
              </button>
            </nav>
          )}
        </>
      )}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        className="max-h-[90vh] w-[min(42rem,calc(100vw-32px))] overflow-y-auto"
      >
        <DialogTitle className="sr-only">{t(userId ? 'editTitle' : 'createTitle')}</DialogTitle>
        {open && <UserFormPage userId={userId} onClose={() => setOpen(false)} />}
      </Dialog>
    </section>
  );
}
