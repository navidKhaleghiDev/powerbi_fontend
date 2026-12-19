import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  ArrowRight,
  Database,
  LayoutDashboard,
  Plus,
  RefreshCw,
  Search,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  deleteConnector,
  getCdcConnections,
  getConnectorConfig,
} from '@/features/data-flows/api/data-flow-api';
import { CreateConsumerAction } from '@/features/data-flows/molecules/CreateConsumerAction';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function DataFlowsPage() {
  const t = useTranslations('cdcConnections');
  const nav = useTranslations('sidebar');
  const locale = useLocale();
  const isPersian = locale === 'fa';
  const [configs, setConfigs] = useState<Record<string, unknown>>({});
  const [search, setSearch] = useState('');
  const [expandedConfig, setExpandedConfig] = useState<string | null>(null);
  const [deletingName, setDeletingName] = useState<string | null>(null);
  const connectionsQuery = useQuery({
    queryKey: ['cdc-connections'],
    queryFn: getCdcConnections,
  });
  const configMutation = useMutation({ mutationFn: getConnectorConfig });
  const deleteMutation = useMutation({
    mutationFn: deleteConnector,
    onSuccess: () => {
      void invalidateQueries(['cdc-connections']);
      setDeletingName(null);
      setExpandedConfig(null);
    },
  });

  const retrieveConfig = async (source: string) => {
    if (Object.prototype.hasOwnProperty.call(configs, source)) {
      setExpandedConfig((current) => (current === source ? null : source));
      return;
    }
    const config = await configMutation.mutateAsync(source);
    setConfigs((current) => ({ ...current, [source]: config }));
    setExpandedConfig(source);
  };

  const term = search.trim().toLocaleLowerCase();
  const visibleConnections = (connectionsQuery.data ?? []).filter((values) =>
    values.join(' ').toLocaleLowerCase().includes(term),
  );

  return (
    <section
      className="cdc-connections-page mx-auto flex w-full max-w-7xl flex-col gap-6 p-5 md:p-8 [@media(max-width:800px)]:min-w-0 [@media(max-width:800px)]:p-0! [body.workspace-canvas_&]:min-w-0"
      dir={isPersian ? 'rtl' : 'ltr'}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5 [body.workspace-canvas_&]:border-(--night-border)">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
            <Database size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-xs font-semibold text-blue-700">{t('eyebrow')}</p>
            <Typography
              as="h1"
              variant={null}
              className="mt-1 text-2xl font-semibold text-slate-950 [body.workspace-canvas_&]:text-[clamp(1.25rem,2vw,1.65rem)] [body.workspace-canvas_&]:leading-normal [body.workspace-canvas_&]:tracking-[-0.02em]"
            >
              {t('title')}
            </Typography>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">{t('description')}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/$locale"
            params={{ locale }}
            title={nav('home')}
            aria-label={nav('home')}
            className="grid size-10 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
          >
            <LayoutDashboard size={17} aria-hidden="true" />
          </Link>
          <Link
            to="/$locale/cdc-connections/new"
            params={{ locale }}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#2647b1] px-4 text-sm font-semibold text-white transition hover:bg-[#1c3998]"
          >
            <Plus size={16} aria-hidden="true" />
            {t('create')}
          </Link>
        </div>
      </header>

      {connectionsQuery.isPending ? (
        <LoadingSkeleton isPending variant="grid" count={3} />
      ) : connectionsQuery.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 p-5">
          <p className="m-0 text-sm text-red-700">{t('error')}</p>
          <Button type="button" variant="outline" onClick={() => void connectionsQuery.refetch()}>
            <RefreshCw size={16} aria-hidden="true" />
            {t('retry')}
          </Button>
        </div>
      ) : connectionsQuery.data.length === 0 ? (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
          <span className="grid size-14 place-items-center rounded-full border border-slate-200 bg-white text-slate-500">
            <Database size={25} aria-hidden="true" />
          </span>
          <Typography as="h2" variant={null} className="mt-4 text-lg font-semibold text-slate-950">
            {t('emptyTitle')}
          </Typography>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600">{t('emptyHelp')}</p>
          <Link
            to="/$locale/cdc-connections/new"
            params={{ locale }}
            className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#2647b1] px-4 text-sm font-semibold text-white transition hover:bg-[#1c3998]"
          >
            {t('create')}
            {isPersian ? <ArrowRight className="rotate-180" size={16} /> : <ArrowRight size={16} />}
          </Link>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="m-0 text-sm font-medium text-slate-600">
              {t('count', { count: connectionsQuery.data.length })}
            </p>
            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:max-w-md">
              <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-slate-500 transition focus-within:border-[#3267ed] focus-within:ring-2 focus-within:ring-[#3267ed]/15">
                <Search size={16} aria-hidden="true" />
                <SearchInput
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('searchPlaceholder')}
                  aria-label={t('searchPlaceholder')}
                  className="w-full min-w-0 border-0 bg-transparent text-sm text-slate-950 outline-0 placeholder:text-slate-400"
                />
                {search ? (
                  <button
                    type="button"
                    aria-label={t('clearSearch')}
                    onClick={() => setSearch('')}
                    className="grid size-6 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                ) : null}
              </label>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label={t('refresh')}
                title={t('refresh')}
                disabled={connectionsQuery.isFetching}
                onClick={() => void connectionsQuery.refetch()}
              >
                <RefreshCw
                  size={15}
                  aria-hidden="true"
                  className={connectionsQuery.isFetching ? 'animate-spin' : ''}
                />
              </Button>
            </div>
          </div>

          {visibleConnections.length === 0 ? (
            <div className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50/60 px-6 text-center">
              <Search className="text-slate-400" size={24} aria-hidden="true" />
              <Typography
                as="h2"
                variant={null}
                className="mt-3 text-base font-semibold text-slate-950"
              >
                {t('searchEmptyTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">{t('searchEmptyHelp')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
              {visibleConnections.map((values, index) => {
                const name = values[0];
                const details = values.slice(1);
                const hasConfig = Boolean(
                  name && Object.prototype.hasOwnProperty.call(configs, name),
                );

                return (
                  <article
                    key={values.join('|')}
                    className="min-w-0 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-[0_4px_18px_rgb(30_54_94/5%)]"
                  >
                    <div className="flex min-h-24 items-start justify-between gap-3 border-b border-slate-100 p-4">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#edf8fe] text-[#0f766e]">
                          <Database size={17} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="m-0 text-xs font-medium text-slate-500">
                            {t('connectionNumber', { number: index + 1 })}
                          </p>
                          <h2
                            className="mt-1 mb-0 truncate text-base font-semibold text-slate-950"
                            title={name}
                          >
                            {name || t('connectionNumber', { number: index + 1 })}
                          </h2>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">
                        {t('configured')}
                      </span>
                    </div>

                    <div className="min-h-24 p-4">
                      <p className="m-0 mb-2 text-xs font-semibold text-slate-500">
                        {t('details')}
                      </p>
                      {details.length ? (
                        <div className="flex flex-wrap gap-2">
                          {details.map((value) => (
                            <span
                              key={value}
                              className="max-w-full rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-xs break-all text-slate-700"
                            >
                              {value}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="m-0 text-sm text-slate-500">{t('noAdditionalDetails')}</p>
                      )}
                    </div>

                    {name ? (
                      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 p-3">
                        <CreateConsumerAction connectorName={name} />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={configMutation.isPending}
                          onClick={() => void retrieveConfig(name).catch(() => undefined)}
                        >
                          <Settings2 size={15} aria-hidden="true" />
                          {configMutation.isPending && configMutation.variables === name
                            ? t('retrieving')
                            : expandedConfig === name
                              ? t('hideConfig')
                              : t('retrieveConfig')}
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={deleteMutation.isPending}
                          onClick={() => setDeletingName(name)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          {t('delete')}
                        </Button>
                      </div>
                    ) : null}

                    {name && hasConfig && expandedConfig === name ? (
                      <div className="border-t border-slate-200 bg-slate-50 p-4">
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <p className="m-0 text-xs font-semibold text-slate-700">
                            {t('configTitle')}
                          </p>
                          <button
                            type="button"
                            onClick={() => setExpandedConfig(null)}
                            className="grid size-7 place-items-center rounded-md text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
                            aria-label={t('hideConfig')}
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <pre className="max-h-72 overflow-auto rounded-md border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-800">
                          {JSON.stringify(configs[name], null, 2)}
                        </pre>
                      </div>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      <Dialog
        open={Boolean(deletingName)}
        onClose={() => setDeletingName(null)}
        className="w-[min(28rem,calc(100vw-32px))]"
      >
        <header>
          <DialogTitle>{t('delete')}</DialogTitle>
        </header>
        <p className="m-0 text-sm leading-6 text-slate-600">
          {t('confirmDelete', { name: deletingName ?? '' })}
        </p>
        {deleteMutation.isError ? (
          <p role="alert" className="mt-3 text-sm text-red-700">
            {deleteMutation.error.message}
          </p>
        ) : null}
        <footer className="mt-6 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={() => setDeletingName(null)}>
            {isPersian ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingName)
                void deleteMutation.mutateAsync(deletingName).catch(() => undefined);
            }}
          >
            {t('delete')}
          </Button>
        </footer>
      </Dialog>
    </section>
  );
}
