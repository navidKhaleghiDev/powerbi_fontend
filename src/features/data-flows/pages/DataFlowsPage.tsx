import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Database, Plus, RefreshCw, Settings2, Trash2 } from 'lucide-react';
import { Fragment, useState } from 'react';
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
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

export function DataFlowsPage() {
  const t = useTranslations('cdcConnections');
  const locale = useLocale();
  const isPersian = locale === 'fa';
  const [configs, setConfigs] = useState<Record<string, unknown>>({});
  const [configName, setConfigName] = useState<string | null>(null);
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
      setConfigName(null);
    },
  });

  const retrieveConfig = async (source: string) => {
    setConfigName(source);
    if (Object.prototype.hasOwnProperty.call(configs, source)) return;
    const config = await configMutation.mutateAsync(source);
    setConfigs((current) => ({ ...current, [source]: config }));
  };

  return (
    <section
      className="cdc-connections-page flex w-full min-w-0 flex-col gap-6 p-[25px] [body.workspace-canvas_&]:min-w-0"
      dir={isPersian ? 'rtl' : 'ltr'}
    >
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5 [body.workspace-canvas_&]:border-(--night-border)">
        <Typography as="h1" variant={null} className="m-0 text-xl font-semibold text-slate-950">
          {t('title')}
        </Typography>
        <div className="flex items-center gap-2">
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
        <div className="min-w-0 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-[0_4px_18px_rgb(30_54_94/5%)]">
          <table className="w-full min-w-[760px] text-start text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th scope="col" className="px-4 py-3 text-start">
                  {t('table.number')}
                </th>
                <th scope="col" className="px-4 py-3 text-start">
                  {t('table.name')}
                </th>
                <th scope="col" className="px-4 py-3 text-start">
                  {t('table.status')}
                </th>
                <th scope="col" className="px-4 py-3 text-start">
                  {t('table.details')}
                </th>
                <th scope="col" className="px-4 py-3 text-end">
                  <span className="sr-only">{t('table.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {connectionsQuery.data.map((values, index) => {
                const name = values[0];
                const details = values.slice(1);

                return (
                  <Fragment key={values.join('|')}>
                    <tr className="align-top hover:bg-slate-50/60">
                      <td className="px-4 py-4 text-slate-600">
                        {new Intl.NumberFormat(locale).format(index + 1)}
                      </td>
                      <th scope="row" className="px-4 py-4 text-start font-semibold text-slate-950">
                        <span className="inline-block max-w-full break-all" dir="auto">
                          {name || t('connectionNumber', { number: index + 1 })}
                        </span>
                      </th>
                      <td className="px-4 py-4">
                        <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                          {t('configured')}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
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
                          t('noAdditionalDetails')
                        )}
                      </td>
                      <td className="relative min-w-36 p-0">
                        {name ? (
                          <div className="absolute inset-y-0 end-4 flex items-stretch justify-end gap-1">
                            <CreateConsumerAction connectorName={name} />
                            <button
                              type="button"
                              disabled={configMutation.isPending}
                              onClick={() => void retrieveConfig(name).catch(() => undefined)}
                              aria-haspopup="dialog"
                              aria-label={t('retrieveConfig')}
                              className="group inline-flex items-center gap-0 px-2 text-sm font-medium text-slate-600 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 disabled:opacity-50"
                            >
                              <Settings2 size={15} aria-hidden="true" />
                              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all group-hover:ms-1.5 group-hover:max-w-64 group-hover:opacity-100 group-focus-visible:ms-1.5 group-focus-visible:max-w-64 group-focus-visible:opacity-100">
                                {configMutation.isPending && configMutation.variables === name
                                  ? t('retrieving')
                                  : t('retrieveConfig')}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={deleteMutation.isPending}
                              onClick={() => setDeletingName(name)}
                              aria-label={t('delete')}
                              className="group inline-flex items-center gap-0 px-2 text-sm font-medium text-red-700 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-red-700 disabled:opacity-50"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                              <span className="max-w-0 overflow-hidden whitespace-nowrap opacity-0 transition-all group-hover:ms-1.5 group-hover:max-w-64 group-hover:opacity-100 group-focus-visible:ms-1.5 group-focus-visible:max-w-64 group-focus-visible:opacity-100">
                                {t('delete')}
                              </span>
                            </button>
                          </div>
                        ) : null}
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog
        open={configName !== null}
        onClose={() => setConfigName(null)}
        className="w-[min(48rem,calc(100vw-32px))]"
      >
        <DialogTitle className="pe-10 text-lg font-semibold text-slate-950">
          {t('configTitle')}
        </DialogTitle>
        <p className="mt-2 mb-4 text-sm break-all text-slate-600" dir="auto">
          {configName}
        </p>
        {configName && Object.prototype.hasOwnProperty.call(configs, configName) ? (
          <pre
            dir="ltr"
            className="max-h-[60vh] overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-4 text-start text-xs leading-6 text-slate-800"
          >
            {JSON.stringify(configs[configName], null, 2)}
          </pre>
        ) : configMutation.isError && configMutation.variables === configName ? (
          <div className="space-y-3 py-4 text-sm text-red-700" role="alert">
            <p>{t('configLoadError')}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => configName && void retrieveConfig(configName).catch(() => undefined)}
            >
              {t('retry')}
            </Button>
          </div>
        ) : (
          <p className="py-6 text-sm text-slate-600" role="status">
            {t('retrieving')}
          </p>
        )}
      </Dialog>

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
