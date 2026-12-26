import { useMutation } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, LoaderCircle } from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { SemanticCodeView } from '@/features/dashboards/molecules/SemanticCodeView';
import {
  getDatabaseColumns,
  useGetConnectorConfig,
  useGetConnectorDetails,
  type DatabaseCredentials,
} from '@/features/data-flows/api/data-flow-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { SegmentedTabs } from '@/shared/ui/molecules/segmented-tabs/segmented-tabs';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

interface ConnectionDetailsProps {
  config: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function textValue(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value))
    return value.filter((item): item is string => typeof item === 'string').join(', ');
  return '';
}

function ConnectionDetails({ config }: ConnectionDetailsProps) {
  const t = useTranslations('cdcConnections');
  const parent = isRecord(config) ? config : {};
  const record = isRecord(parent.config) ? parent.config : parent;
  const database = textValue(record['database.names'] ?? record['database.dbname']);
  const host = textValue(record['database.hostname'] ?? record.host);
  const port = Number(record['database.port'] ?? record.port);
  const connectorClass = textValue(record['connector.class']).toLowerCase();
  const explicitType = textValue(parent.db_type ?? record.db_type ?? record['database.type']);
  const dbType =
    explicitType ||
    (connectorClass.includes('postgres')
      ? 'postgresql'
      : connectorClass.includes('mysql')
        ? 'mysql'
        : connectorClass.includes('sqlserver')
          ? 'sqlserver'
          : connectorClass.includes('oracle')
            ? 'oracle'
            : '');
  const databaseNames = database
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const tables = [
    ...new Set(
      textValue(record['table.include.list'])
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [databaseChoice, setDatabaseChoice] = useState(
    databaseNames.length === 1 ? (databaseNames[0] ?? '') : '',
  );
  const [showCredentialsError, setShowCredentialsError] = useState(false);
  const columnMutation = useMutation({
    mutationFn: ({ credentials, table }: { credentials: DatabaseCredentials; table: string }) =>
      getDatabaseColumns(credentials, table),
  });
  const canLoad = Boolean(dbType && host && Number.isInteger(port) && port > 0 && port <= 65535);

  function loadColumns(table: string) {
    setSelectedTable(table);
    if (!databaseChoice.trim() || !username.trim() || !password) {
      setShowCredentialsError(true);
      return;
    }
    if (!canLoad) return;
    setShowCredentialsError(false);
    columnMutation.mutate({
      credentials: {
        db_type: dbType,
        host,
        port,
        database: databaseChoice.trim(),
        username: username.trim(),
        password,
      },
      table,
    });
  }

  return (
    <div className="space-y-5">
      <section className="space-y-3" aria-labelledby="connection-tables-title">
        <h3 id="connection-tables-title" className="text-sm font-semibold text-text-primary">
          {t('view.tables', { count: tables.length })}
        </h3>
        {tables.length ? (
          <div className="max-h-48 overflow-auto rounded-lg border border-border-subtle">
            <ul className="divide-y divide-border-subtle">
              {tables.map((table) => (
                <li key={table}>
                  <button
                    type="button"
                    className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-start text-sm transition-colors hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-blue-600 ${selectedTable === table ? 'bg-blue-50 text-blue-700' : 'text-text-primary'}`}
                    onClick={() => loadColumns(table)}
                  >
                    <bdi dir="ltr" className="break-all">
                      {table}
                    </bdi>
                    <span className="shrink-0 text-xs text-blue-700">
                      {t('view.columnsAction')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="text-sm text-text-secondary">{t('view.noTables')}</p>
        )}
      </section>
      {selectedTable && (
        <section
          className="space-y-3 rounded-lg border border-border-subtle p-4"
          aria-label={t('view.columnsFor', { table: selectedTable })}
        >
          <h3 className="text-sm font-semibold text-text-primary">
            {t('view.columnsFor', { table: selectedTable })}
          </h3>
          {!canLoad ? (
            <p className="text-sm text-red-700" role="alert">
              {t('view.missingConnection')}
            </p>
          ) : (
            <>
              <p className="text-xs text-text-secondary">{t('view.credentialsHelp')}</p>
              <form
                className="grid gap-3 sm:grid-cols-3"
                onSubmit={(event) => {
                  event.preventDefault();
                  loadColumns(selectedTable);
                }}
              >
                <label className="grid gap-1 text-xs text-text-secondary">
                  {t('view.database')}
                  <Input
                    className="rounded-lg border-slate-200 bg-white text-slate-900"
                    value={databaseChoice}
                    onChange={(event) => {
                      setDatabaseChoice(event.target.value);
                      columnMutation.reset();
                    }}
                    autoComplete="off"
                  />
                </label>
                <label className="grid gap-1 text-xs text-text-secondary">
                  {t('view.username')}
                  <Input
                    className="rounded-lg border-slate-200 bg-white text-slate-900"
                    value={username}
                    onChange={(event) => {
                      setUsername(event.target.value);
                      columnMutation.reset();
                    }}
                    autoComplete="username"
                  />
                </label>
                <label className="grid gap-1 text-xs text-text-secondary">
                  {t('view.password')}
                  <Input
                    type="password"
                    className="rounded-lg border-slate-200 bg-white text-slate-900"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      columnMutation.reset();
                    }}
                    autoComplete="current-password"
                  />
                </label>
                {showCredentialsError && (
                  <p className="text-sm text-red-700 sm:col-span-3" role="alert">
                    {t('view.credentialsRequired')}
                  </p>
                )}
                <div className="sm:col-span-3">
                  <Button type="submit" disabled={columnMutation.isPending}>
                    {columnMutation.isPending ? t('view.loadingColumns') : t('view.loadColumns')}
                  </Button>
                </div>
              </form>
              {columnMutation.isError && columnMutation.variables?.table === selectedTable && (
                <p role="alert" className="text-sm text-red-700">
                  {t('view.columnsError')}
                </p>
              )}
              {columnMutation.isSuccess &&
                columnMutation.variables?.table === selectedTable &&
                (columnMutation.data.columns.length ? (
                  <div className="max-h-56 overflow-auto rounded-lg border border-border-subtle">
                    <table className="w-full text-start text-sm">
                      <thead className="sticky top-0 bg-surface-muted">
                        <tr>
                          <th scope="col" className="px-3 py-2 text-start">
                            {t('view.column')}
                          </th>
                          <th scope="col" className="px-3 py-2 text-start">
                            {t('view.type')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {columnMutation.data.columns.map((column) => (
                          <tr key={column.column_name}>
                            <td className="px-3 py-2 text-start">
                              <bdi dir="auto">{column.column_name}</bdi>
                            </td>
                            <td className="px-3 py-2 text-start">
                              <bdi dir="auto">{column.data_type}</bdi>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-text-secondary">{t('view.noColumns')}</p>
                ))}
            </>
          )}
        </section>
      )}
    </div>
  );
}

export function ConnectionDetailsPage() {
  const { connectorName } = useParams({ from: '/$locale/cdc-connections/$connectorName/' });
  const locale = useLocale();
  const t = useTranslations('cdcConnections');
  const [activeTab, setActiveTab] = useState<'overview' | 'tables' | 'json'>('overview');
  const detailsQuery = useGetConnectorDetails(connectorName);
  const configQuery = useGetConnectorConfig(connectorName);
  const details = isRecord(detailsQuery.data) ? detailsQuery.data : {};
  const status = isRecord(details.status) ? details.status : details;
  const connectorStatus = isRecord(status.connector)
    ? textValue(status.connector.state)
    : textValue(status.connector);
  const tasks = Array.isArray(status.tasks) ? status.tasks : null;
  const configParent = isRecord(configQuery.data) ? configQuery.data : {};
  const config = isRecord(configParent.config) ? configParent.config : configParent;
  const database = textValue(config['database.names'] ?? config['database.dbname']);
  const port = textValue(config['database.port'] ?? config.port);

  return (
    <div dir={locale === 'fa' ? 'rtl' : 'ltr'} className="min-h-full bg-[#f5f8fc]">
      <header className="flex min-h-16 items-center border-b border-border-subtle bg-surface-info-subtle px-5 sm:px-7">
        <Link
          to="/$locale/cdc-connections"
          params={{ locale }}
          aria-label={t('view.back')}
          className="grid size-8 shrink-0 place-items-center rounded-md text-icon-secondary transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand"
        >
          {locale === 'fa' ? (
            <ArrowRight size={18} aria-hidden="true" />
          ) : (
            <ArrowLeft size={18} aria-hidden="true" />
          )}
        </Link>
        <Typography
          as="h1"
          variant={null}
          className="m-0 ms-3 text-lg font-semibold text-text-primary"
        >
          {t('view.pageTitle')}
        </Typography>
      </header>
      <section className="flex min-h-[calc(100dvh-4rem)] w-full flex-col gap-4 p-3 sm:p-4 lg:p-6">
        <ContentLayout className="flex-1 items-stretch xl:grid-cols-1">
          <ContentLayout.MainContent className="h-full xl:col-span-full">
            <ContentLayout.MainContent.Body className="flex-1 space-y-6 p-5 md:p-6">
              <div className="cdc-detail-tabs">
                <SegmentedTabs
                  ariaLabel={t('view.tabsLabel')}
                  idPrefix="cdc-detail"
                  value={activeTab}
                  onValueChange={setActiveTab}
                  tabs={[
                    { value: 'overview', label: t('view.tabOverview') },
                    { value: 'tables', label: t('view.tabTables') },
                    { value: 'json', label: t('view.tabJson') },
                  ]}
                />
              </div>
              <div
                id="cdc-detail-overview-panel"
                role="tabpanel"
                aria-labelledby="cdc-detail-overview-tab"
                hidden={activeTab !== 'overview'}
                className="space-y-6"
              >
                <section className="space-y-3" aria-labelledby="connector-runtime-title">
                  <h3
                    id="connector-runtime-title"
                    className="text-base font-semibold text-text-primary"
                  >
                    {t('view.runtimeTitle')}
                  </h3>
                  {detailsQuery.isPending ? (
                    <p className="flex items-center gap-2 text-sm text-text-secondary">
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      {t('retrieving')}
                    </p>
                  ) : detailsQuery.isError ? (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                      <span>{t('view.runtimeError')}</span>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void detailsQuery.refetch()}
                      >
                        {t('retry')}
                      </Button>
                    </div>
                  ) : (
                    <>
                      <dl className="grid gap-3 sm:grid-cols-3">
                        {[
                          [t('view.connectorType'), textValue(details.type)],
                          [t('view.connectorState'), connectorStatus],
                        ].map(([label, value]) => (
                          <div
                            key={label}
                            className="rounded-lg border border-border-subtle bg-surface-muted p-3"
                          >
                            <dt className="text-xs text-text-secondary">{label}</dt>
                            <dd className="m-0 mt-1 text-start text-sm font-semibold break-all text-text-primary">
                              <bdi dir="auto">{value || '—'}</bdi>
                            </dd>
                          </div>
                        ))}
                        <div className="rounded-lg border border-border-subtle bg-surface-muted p-3">
                          <dt className="text-xs text-text-secondary">{t('view.taskCount')}</dt>
                          <dd className="m-0 mt-1 flex flex-wrap items-center gap-3 text-sm font-semibold text-text-primary">
                            <bdi>{tasks ? String(tasks.length) : '—'}</bdi>
                            {tasks && tasks.length > 0 && (
                              <div
                                className="flex flex-wrap items-center gap-3"
                                aria-label={t('view.taskIndicators')}
                              >
                                {tasks.map((task) => {
                                  const item = isRecord(task) ? task : {};
                                  const state =
                                    textValue(item.state) || (typeof task === 'string' ? task : '');
                                  const taskId = textValue(item.id);
                                  const active = state.toUpperCase() === 'RUNNING';
                                  const failed = state.toUpperCase() === 'FAILED';
                                  const label = t('view.taskIndicator', {
                                    id: taskId || '—',
                                    status: state || t('view.unknownStatus'),
                                  });
                                  return (
                                    <span
                                      key={taskId || JSON.stringify(task)}
                                      role="img"
                                      aria-label={label}
                                      title={label}
                                      className="relative inline-flex size-3 shrink-0"
                                    >
                                      {active && (
                                        <span
                                          aria-hidden="true"
                                          className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75 motion-reduce:animate-none"
                                        />
                                      )}
                                      <span
                                        aria-hidden="true"
                                        className={`relative inline-flex size-3 rounded-full ${active ? 'bg-green-600' : failed ? 'bg-red-600' : 'bg-slate-400'}`}
                                      />
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </dd>
                        </div>
                      </dl>
                    </>
                  )}
                </section>
                <section
                  className="space-y-3 border-t border-border-subtle pt-5"
                  aria-labelledby="connector-config-title"
                >
                  <h3
                    id="connector-config-title"
                    className="text-base font-semibold text-text-primary"
                  >
                    {t('configTitle')}
                  </h3>
                  {configQuery.isPending ? (
                    <p className="flex items-center gap-2 text-sm text-text-secondary">
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      {t('retrieving')}
                    </p>
                  ) : configQuery.isError ? (
                    <div
                      role="alert"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    >
                      <span>{t('configLoadError')}</span>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void configQuery.refetch()}
                      >
                        {t('retry')}
                      </Button>
                    </div>
                  ) : (
                    <dl className="grid gap-3 sm:grid-cols-3">
                      {[
                        [t('view.name'), connectorName],
                        [t('view.database'), database],
                        [t('view.port'), port],
                      ].map(([label, value]) => (
                        <div
                          key={label}
                          className="min-w-0 rounded-lg border border-border-subtle bg-surface-muted p-3"
                        >
                          <dt className="text-xs text-text-secondary">{label}</dt>
                          <dd className="m-0 mt-1 text-start text-sm font-semibold break-all text-text-primary">
                            <bdi dir="auto">{value || '—'}</bdi>
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </section>
              </div>
              <div
                id="cdc-detail-tables-panel"
                role="tabpanel"
                aria-labelledby="cdc-detail-tables-tab"
                hidden={activeTab !== 'tables'}
              >
                {configQuery.isPending ? (
                  <p className="flex items-center gap-2 text-sm text-text-secondary">
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                    {t('retrieving')}
                  </p>
                ) : configQuery.isError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                  >
                    <span>{t('configLoadError')}</span>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void configQuery.refetch()}
                    >
                      {t('retry')}
                    </Button>
                  </div>
                ) : (
                  <ConnectionDetails key={connectorName} config={configQuery.data} />
                )}
              </div>
              <div
                id="cdc-detail-json-panel"
                role="tabpanel"
                aria-labelledby="cdc-detail-json-tab"
                hidden={activeTab !== 'json'}
                className="space-y-5"
              >
                {activeTab === 'json' && (
                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold text-text-primary">{t('view.json')}</h3>
                    {configQuery.isPending ? (
                      <p className="text-sm text-text-secondary">{t('retrieving')}</p>
                    ) : configQuery.isError ? (
                      <div className="flex items-center gap-3 text-sm text-red-700" role="alert">
                        <span>{t('configLoadError')}</span>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => void configQuery.refetch()}
                        >
                          {t('retry')}
                        </Button>
                      </div>
                    ) : (
                      <div className="overflow-hidden rounded-lg border border-border-subtle">
                        <SemanticCodeView
                          value={JSON.stringify(configQuery.data, null, 2) ?? ''}
                          format="json"
                        />
                      </div>
                    )}
                  </section>
                )}
              </div>
            </ContentLayout.MainContent.Body>
          </ContentLayout.MainContent>
        </ContentLayout>
      </section>
    </div>
  );
}
