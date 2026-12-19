import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Database,
  LoaderCircle,
  RefreshCw,
  Search,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  createConnector,
  getDatabaseColumns,
  getDatabaseTables,
  getDatabaseTypes,
  testDatabaseConnection,
  type DatabaseCredentials,
  type DatabaseTable,
  type DatabaseType,
  type SuggestedColumn,
} from '@/features/data-flows/api/data-flow-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Typography } from '@/shared/ui/atoms/typography/typography';

type Step = 'source' | 'connection' | 'tables' | 'columns' | 'connector' | 'complete';
const steps: Exclude<Step, 'complete'>[] = [
  'source',
  'connection',
  'tables',
  'columns',
  'connector',
];
const emptyConnection: DatabaseCredentials = {
  db_type: '',
  host: '',
  port: 5432,
  database: '',
  username: '',
  password: '',
};

const inputLabels = {
  host: 'Host',
  port: 'Port',
  database: 'Database',
  username: 'Username',
  password: 'Password',
  connectorName: 'Connector name',
  topicPrefix: 'Topic prefix',
  slotName: 'Replication slot name',
  publicationName: 'Publication name',
} as const;
const sqlServerInputLabels = {
  host: 'hostname',
  port: 'port',
  database: 'database.names',
  username: 'database.user',
  password: 'database.password',
  connectorName: 'name',
  topicPrefix: 'topic.prefix',
  slotName: 'slot.name',
  publicationName: 'publication.name',
} as const;

export function DataFlowPage() {
  const t = useTranslations('dataFlow');
  const locale = useLocale();
  const isPersian = locale === 'fa';
  const [step, setStep] = useState<Step>('source');
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [ordering, setOrdering] = useState('db_type');
  const [page, setPage] = useState(1);
  const [source, setSource] = useState<DatabaseType | null>(null);
  const [connection, setConnection] = useState<DatabaseCredentials>(emptyConnection);
  const [connectionIsTested, setConnectionIsTested] = useState(false);
  const [tables, setTables] = useState<DatabaseTable[]>([]);
  const [selectedTables, setSelectedTables] = useState<DatabaseTable[]>([]);
  const [columnsByTable, setColumnsByTable] = useState<Record<string, SuggestedColumn[]>>({});
  const [isLoadingColumns, setIsLoadingColumns] = useState(false);
  const [connectorName, setConnectorName] = useState('');
  const [topicPrefix, setTopicPrefix] = useState('');
  const [tableIncludeList, setTableIncludeList] = useState('');
  const [slotName, setSlotName] = useState('');
  const [publicationName, setPublicationName] = useState('');
  const [databaseEncrypt, setDatabaseEncrypt] = useState(true);
  const [trustServerCertificate, setTrustServerCertificate] = useState(true);
  const typesQuery = useQuery({
    queryKey: ['database-types', { category, search, ordering, page }],
    queryFn: () => getDatabaseTypes({ category, search, ordering, page }),
    enabled: step === 'source',
  });
  const testConnectionMutation = useMutation({ mutationFn: testDatabaseConnection });
  const tablesMutation = useMutation({ mutationFn: getDatabaseTables });
  const columnsMutation = useMutation({
    mutationFn: ({ table }: { table: string }) => getDatabaseColumns(connection, table),
  });
  const connectorMutation = useMutation({ mutationFn: createConnector });
  const isSqlServer = connection.db_type.toLowerCase().includes('sqlserver');
  const activeIndex = steps.indexOf(step === 'complete' ? 'connector' : step);
  const canTestConnection = Boolean(
    connection.host.trim() &&
    connection.port > 0 &&
    connection.database.trim() &&
    connection.username.trim() &&
    connection.password,
  );
  const canCreateConnector = Boolean(
    connectorName.trim() &&
    topicPrefix.trim() &&
    (!isSqlServer || tableIncludeList.trim()) &&
    (isSqlServer || (slotName.trim() && publicationName.trim())),
  );
  const setConnectionValue = (field: keyof DatabaseCredentials, value: string) => {
    setConnection((current) => ({
      ...current,
      [field]: field === 'port' ? Number(value) : value,
    }));
    setConnectionIsTested(false);
  };

  const selectSource = (databaseType: DatabaseType) => {
    setSource(databaseType);
    const isSqlServerType = databaseType.db_type.toLowerCase().includes('sqlserver');
    setConnection({
      ...emptyConnection,
      db_type: databaseType.db_type,
      host: isSqlServerType ? 'bi-mssql' : '',
      port: isSqlServerType ? 1433 : emptyConnection.port,
      database: isSqlServerType ? 'SepidarDev' : '',
      username: isSqlServerType ? 'debezium' : '',
    });
    setConnectorName(isSqlServerType ? 'sepidar_cdc' : '');
    setTopicPrefix(isSqlServerType ? 'sepidar' : '');
    setTableIncludeList(isSqlServerType ? 'SLS.Invoice, SLS.InvoiceItem' : '');
    setDatabaseEncrypt(true);
    setTrustServerCertificate(true);
    setConnectionIsTested(false);
    setStep('connection');
  };

  const loadTables = async () => {
    const result = await tablesMutation.mutateAsync(connection);
    setTables(result);
    if (isSqlServer) {
      const defaultNames = new Set(['sls.invoice', 'sls.invoiceitem']);
      const defaultTables = result.filter((table) =>
        defaultNames.has(`${table.schema_name}.${table.table_name}`.toLowerCase()),
      );
      setSelectedTables(defaultTables);
    }
    setStep('tables');
  };

  const toggleTable = (table: DatabaseTable) => {
    const qualifiedName = `${table.schema_name}.${table.table_name}`;
    const next = selectedTables.some(
      (item) => `${item.schema_name}.${item.table_name}` === qualifiedName,
    )
      ? selectedTables.filter((item) => `${item.schema_name}.${item.table_name}` !== qualifiedName)
      : [...selectedTables, table];
    setSelectedTables(next);
    if (isSqlServer) {
      setTableIncludeList(next.map((item) => `${item.schema_name}.${item.table_name}`).join(', '));
    }
  };

  const loadSelectedColumns = async () => {
    if (!selectedTables.length) return;
    setIsLoadingColumns(true);
    try {
      const results = await Promise.all(
        selectedTables.map(async (table) => {
          const qualifiedName = `${table.schema_name}.${table.table_name}`;
          const result = await columnsMutation.mutateAsync({ table: qualifiedName });
          return [qualifiedName, result.columns] as const;
        }),
      );
      setColumnsByTable(Object.fromEntries(results));
      const firstTable = selectedTables[0];
      if (!firstTable) return;
      const base = `${connection.database}-${firstTable.table_name}`
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '-');
      if (!isSqlServer) {
        setConnectorName(`${base}-connector`);
        setTopicPrefix(base);
      }
      setSlotName(`${firstTable.table_name}_slot`.toLowerCase().replace(/[^a-z0-9_]+/g, '_'));
      setPublicationName(
        `${firstTable.table_name}_publication`.toLowerCase().replace(/[^a-z0-9_]+/g, '_'),
      );
      setStep('columns');
    } finally {
      setIsLoadingColumns(false);
    }
  };

  const createFlowConnector = async () => {
    if (!selectedTables.length) return;
    const selectedTableNames = isSqlServer
      ? tableIncludeList.trim()
      : selectedTables.map((table) => `${table.schema_name}.${table.table_name}`).join(', ');
    await connectorMutation.mutateAsync({
      name: connectorName,
      db_type: connection.db_type,
      config: {
        'database.hostname': connection.host,
        'database.port': connection.port,
        'database.user': connection.username,
        'database.password': connection.password,
        'topic.prefix': topicPrefix,
        'table.include.list': selectedTableNames,
        ...(isSqlServer
          ? {
              'database.names': connection.database,
              'database.encrypt': databaseEncrypt,
              'database.trustServerCertificate': trustServerCertificate,
            }
          : {
              'database.dbname': connection.database,
              'slot.name': slotName,
              'publication.name': publicationName,
            }),
      },
    });
    setStep('complete');
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';
  const currentTableNames = selectedTables
    .map((table) => `${table.schema_name}.${table.table_name}`)
    .join(', ');

  return (
    <section
      className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-5 md:p-8 [@media(max-width:800px)]:min-w-0 [@media(max-width:800px)]:p-0!"
      dir={isPersian ? 'rtl' : 'ltr'}
    >
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
        <div className="flex min-w-0 items-start gap-3">
          <Link
            to="/$locale/cdc-connections"
            params={{ locale }}
            className="grid size-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950"
            aria-label={t('back')}
          >
            {isPersian ? (
              <ArrowRight size={17} aria-hidden="true" />
            ) : (
              <ArrowLeft size={17} aria-hidden="true" />
            )}
          </Link>
          <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-700">
            <Workflow size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="m-0 text-xs font-semibold text-blue-700">{t('eyebrow')}</p>
            <Typography
              as="h1"
              variant={null}
              className="mt-1 text-2xl font-semibold text-slate-950"
            >
              {t('title')}
            </Typography>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">{t('description')}</p>
          </div>
        </div>
        {source ? (
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 px-3 py-1.5 text-sm text-blue-700">
            <Database size={15} aria-hidden="true" />
            {t('sourceDatabase', { type: source.db_type })}
          </span>
        ) : null}
      </header>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5" aria-label={t('steps')}>
        {steps.map((item, index) => (
          <li
            key={item}
            className={`flex min-h-12 items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition sm:text-sm ${
              index === activeIndex
                ? 'border-[#3267ed] bg-[#edf3ff] font-semibold text-[#2647b1]'
                : index < activeIndex
                  ? 'border-emerald-200 bg-emerald-50/50 text-emerald-700'
                  : 'border-slate-200 bg-white text-slate-500'
            }`}
            aria-current={index === activeIndex ? 'step' : undefined}
          >
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-current">
              {index < activeIndex ? <Check size={14} aria-hidden="true" /> : index + 1}
            </span>
            {t(`step.${item}`)}
          </li>
        ))}
      </ol>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white p-5 shadow-[0_4px_18px_rgb(30_54_94/5%)] md:p-7">
        {step === 'source' ? (
          <div className="space-y-5">
            <div>
              <Typography as="h2" variant={null} className="text-xl font-semibold text-slate-900">
                {t('sourceTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">{t('sourceHelp')}</p>
            </div>
            <div className="grid gap-3 md:grid-cols-[minmax(14rem,1fr)_12rem_12rem]">
              <label
                className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-slate-500 transition focus-within:border-[#3267ed] focus-within:ring-2 focus-within:ring-[#3267ed]/15"
                htmlFor="database-type-search"
              >
                <Search size={16} aria-hidden="true" />
                <SearchInput
                  id="database-type-search"
                  className="w-full min-w-0 border-0 bg-transparent text-sm text-slate-950 outline-0 placeholder:text-slate-400"
                  value={search}
                  placeholder={t('search')}
                  aria-label={t('search')}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <SelectField
                className={inputClass}
                aria-label={t('category')}
                value={category}
                onValueChange={(selectedValue) => {
                  setCategory(selectedValue);
                  setPage(1);
                }}
              >
                <SelectOption value="">{t('allCategories')}</SelectOption>
                {(['sql', 'analytic', 'nosql'] as const).map((value) => (
                  <SelectOption key={value} value={value}>
                    {t(`categoryNames.${value}`)}
                  </SelectOption>
                ))}
              </SelectField>
              <SelectField
                className={inputClass}
                aria-label={t('sort')}
                value={ordering}
                onValueChange={(selectedValue) => setOrdering(selectedValue)}
              >
                {(['db_type', '-db_type', 'category', '-category', 'id', '-id'] as const).map(
                  (value) => (
                    <SelectOption key={value} value={value}>
                      {t(`ordering.${value.startsWith('-') ? 'descending' : 'ascending'}`, {
                        field: value.replace('-', ''),
                      })}
                    </SelectOption>
                  ),
                )}
              </SelectField>
            </div>
            {typesQuery.isPending ? (
              <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
                <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
                {t('loadingTypes')}
              </div>
            ) : typesQuery.isError ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 p-4">
                <p className="text-sm text-red-700">{t('loadTypesError')}</p>
                <Button type="button" variant="outline" onClick={() => void typesQuery.refetch()}>
                  <RefreshCw size={15} aria-hidden="true" />
                  {t('retry')}
                </Button>
              </div>
            ) : typesQuery.data.results.length === 0 ? (
              <p className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                {t('noTypes')}
              </p>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {typesQuery.data.results.map((databaseType) => (
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      key={databaseType.id}
                      onClick={() => selectSource(databaseType)}
                      className="flex min-h-28 items-center gap-4 rounded-lg border border-slate-200 bg-white p-4 text-start transition hover:border-[#3267ed] hover:bg-[#edf3ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3267ed]"
                    >
                      {databaseType.image ? (
                        <img
                          className="size-12 shrink-0 object-contain"
                          src={databaseType.image}
                          alt=""
                          loading="lazy"
                        />
                      ) : (
                        <Database className="size-10 shrink-0 text-blue-700" aria-hidden="true" />
                      )}
                      <span className="min-w-0">
                        <strong className="block truncate text-base text-slate-900">
                          {databaseType.db_type}
                        </strong>
                        <span className="mt-1 block text-xs text-slate-600">
                          {databaseType.category}
                        </span>
                        <span className="mt-2 inline-block rounded-full border border-blue-200 px-2 py-0.5 text-xs text-blue-700">
                          {t('sourceLabel')}
                        </span>
                      </span>
                    </Button>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-4 text-sm text-slate-600">
                  <span>{t('typeCount', { count: typesQuery.data.count })}</span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!typesQuery.data.previous || page <= 1}
                      onClick={() => setPage((value) => Math.max(1, value - 1))}
                    >
                      {isPersian ? (
                        <ArrowRight aria-hidden="true" />
                      ) : (
                        <ArrowLeft aria-hidden="true" />
                      )}
                      {t('previous')}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={!typesQuery.data.next}
                      onClick={() => setPage((value) => value + 1)}
                    >
                      {t('next')}
                      {isPersian ? (
                        <ArrowLeft aria-hidden="true" />
                      ) : (
                        <ArrowRight aria-hidden="true" />
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : null}

        {step === 'connection' ? (
          <div className="space-y-5">
            <div>
              <Typography as="h2" variant={null} className="text-xl font-semibold text-slate-900">
                {t('connectionTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">
                {t('connectionHelp', { type: source?.db_type ?? '' })}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(['host', 'port', 'database', 'username', 'password'] as const).map((field) => (
                <label key={field} className="space-y-1.5 text-sm font-medium text-slate-900">
                  <span>{isSqlServer ? sqlServerInputLabels[field] : inputLabels[field]}</span>
                  <Input
                    className={inputClass}
                    type={field === 'password' ? 'password' : field === 'port' ? 'number' : 'text'}
                    min={field === 'port' ? 1 : undefined}
                    max={field === 'port' ? 65535 : undefined}
                    required
                    autoComplete={field === 'password' ? 'current-password' : 'off'}
                    value={connection[field]}
                    onChange={(event) => setConnectionValue(field, event.target.value)}
                  />
                </label>
              ))}
              {isSqlServer ? (
                <>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <input
                      type="checkbox"
                      checked={databaseEncrypt}
                      onChange={(event) => setDatabaseEncrypt(event.target.checked)}
                    />
                    <span>database.encrypt</span>
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
                    <input
                      type="checkbox"
                      checked={trustServerCertificate}
                      onChange={(event) => setTrustServerCertificate(event.target.checked)}
                    />
                    <span>database.trustServerCertificate</span>
                  </label>
                </>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-5">
              <Button type="button" variant="outline" onClick={() => setStep('source')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={testConnectionMutation.isPending || !canTestConnection}
                  onClick={() => {
                    setConnectionIsTested(false);
                    void testConnectionMutation
                      .mutateAsync(connection)
                      .then(() => setConnectionIsTested(true))
                      .catch(() => undefined);
                  }}
                >
                  {testConnectionMutation.isPending ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw aria-hidden="true" />
                  )}
                  {t('testConnection')}
                </Button>
                <Button
                  type="button"
                  disabled={!connectionIsTested || tablesMutation.isPending}
                  onClick={() => void loadTables().catch(() => undefined)}
                >
                  {tablesMutation.isPending ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {t('continue')}
                  {isPersian ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                </Button>
              </div>
            </div>
            {!connectionIsTested ? (
              <p className="text-xs text-slate-600">{t('testBeforeContinue')}</p>
            ) : null}
          </div>
        ) : null}

        {step === 'tables' ? (
          <div className="space-y-5">
            <div>
              <Typography as="h2" variant={null} className="text-xl font-semibold text-slate-900">
                {t('tablesTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">
                {t('tablesHelp', { database: connection.database })}
              </p>
            </div>
            {tables.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {tables.map((table) => (
                  <Button
                    variant="ghost"
                    size="auto"
                    key={`${table.schema_name}.${table.table_name}`}
                    type="button"
                    onClick={() => toggleTable(table)}
                    disabled={isLoadingColumns}
                    aria-pressed={selectedTables.some(
                      (item) =>
                        `${item.schema_name}.${item.table_name}` ===
                        `${table.schema_name}.${table.table_name}`,
                    )}
                    className={`flex min-h-20 items-center justify-between gap-3 rounded-lg border p-4 text-start transition hover:border-[#3267ed] hover:bg-[#edf3ff] disabled:opacity-60 ${selectedTables.some((item) => `${item.schema_name}.${item.table_name}` === `${table.schema_name}.${table.table_name}`) ? 'border-[#3267ed] bg-[#edf3ff]' : 'border-slate-200 bg-white'}`}
                  >
                    <span>
                      <strong className="block text-slate-900">{table.table_name}</strong>
                      <span className="text-xs text-slate-600">
                        {t('schemaLabel', { schema: table.schema_name })}
                      </span>
                    </span>
                    {selectedTables.some(
                      (item) =>
                        `${item.schema_name}.${item.table_name}` ===
                        `${table.schema_name}.${table.table_name}`,
                    ) ? (
                      <Check className="text-blue-700" size={18} aria-hidden="true" />
                    ) : null}
                  </Button>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-slate-200 p-5 text-sm text-slate-600">
                {t('noTables')}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
              <Button type="button" variant="outline" onClick={() => setStep('connection')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <div className="flex items-center gap-3">
                <span className="text-sm text-slate-600">
                  {t('selectedCount', { count: selectedTables.length })}
                </span>
                <Button
                  type="button"
                  disabled={!selectedTables.length || isLoadingColumns}
                  onClick={() => void loadSelectedColumns().catch(() => undefined)}
                >
                  {isLoadingColumns ? (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  ) : null}
                  {t('inspectSelectedTables')}
                  {isPersian ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {step === 'columns' ? (
          <div className="space-y-5">
            <div>
              <Typography as="h2" variant={null} className="text-xl font-semibold text-slate-900">
                {t('columnsTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">
                {t('columnsHelp', { table: currentTableNames })}
              </p>
            </div>
            <div className="space-y-5">
              {selectedTables.map((table) => {
                const qualifiedName = `${table.schema_name}.${table.table_name}`;
                const tableColumns = columnsByTable[qualifiedName] ?? [];
                return (
                  <section key={qualifiedName} className="space-y-3">
                    <Typography as="h3" variant={null} className="font-semibold text-slate-900">
                      {qualifiedName}
                    </Typography>
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-136 text-start text-sm">
                        <thead className="bg-slate-50 text-slate-600">
                          <tr>
                            <th className="px-4 py-3">{t('columnName')}</th>
                            <th className="px-4 py-3">{t('sourceType')}</th>
                            <th className="px-4 py-3">{t('targetType')}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {tableColumns.length ? (
                            tableColumns.map((column) => (
                              <tr key={column.column_name} className="border-t border-slate-200">
                                <td className="px-4 py-3 font-medium text-slate-900">
                                  {column.column_name}
                                </td>
                                <td className="px-4 py-3 text-slate-600">{column.data_type}</td>
                                <td className="px-4 py-3">
                                  <span
                                    className={
                                      column.consumer_type ? 'text-slate-900' : 'text-amber-700'
                                    }
                                  >
                                    {column.consumer_type
                                      ? `${column.consumer_type} ${t('suggested')}`
                                      : t('manualMapping')}
                                  </span>
                                </td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={3} className="px-4 py-6 text-center text-slate-600">
                                {t('noColumns')}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                );
              })}
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-200 pt-5">
              <Button type="button" variant="outline" onClick={() => setStep('tables')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <Button type="button" onClick={() => setStep('connector')}>
                {t('continue')}
                {isPersian ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
              </Button>
            </div>
          </div>
        ) : null}

        {step === 'connector' ? (
          <div className="space-y-5">
            <div>
              <Typography as="h2" variant={null} className="text-xl font-semibold text-slate-900">
                {t('connectorTitle')}
              </Typography>
              <p className="mt-1 text-sm text-slate-600">
                {t('connectorHelp', { table: currentTableNames })}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {(isSqlServer
                ? ([
                    ['connectorName', connectorName, setConnectorName],
                    ['topicPrefix', topicPrefix, setTopicPrefix],
                  ] as const)
                : ([
                    ['connectorName', connectorName, setConnectorName],
                    ['topicPrefix', topicPrefix, setTopicPrefix],
                    ['slotName', slotName, setSlotName],
                    ['publicationName', publicationName, setPublicationName],
                  ] as const)
              ).map(([field, value, setValue]) => (
                <label key={field} className="space-y-1.5 text-sm font-medium text-slate-900">
                  <span>{isSqlServer ? sqlServerInputLabels[field] : inputLabels[field]}</span>
                  <Input
                    className={inputClass}
                    required
                    value={value}
                    onChange={(event) => setValue(event.target.value)}
                  />
                </label>
              ))}
              {isSqlServer ? (
                <label className="space-y-1.5 text-sm font-medium text-slate-900 sm:col-span-2">
                  <span>table.include.list</span>
                  <Input
                    className={inputClass}
                    required
                    value={tableIncludeList}
                    onChange={(event) => setTableIncludeList(event.target.value)}
                  />
                </label>
              ) : null}
            </div>
            <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              <p>
                <strong className="text-slate-900">{t('selectedSource')}:</strong> {source?.db_type}{' '}
                · {connection.host}:{connection.port}/{connection.database}
              </p>
              <p className="mt-1">
                <strong className="text-slate-900">{t('selectedTables')}:</strong>{' '}
                {currentTableNames}
              </p>
              <p className="mt-1 text-xs break-all">
                table.include.list: {isSqlServer ? tableIncludeList : currentTableNames}
              </p>
              <p className="mt-3 text-xs">{t('connectorCredentialNotice')}</p>
            </div>
            <div className="flex justify-between gap-3 border-t border-slate-200 pt-5">
              <Button type="button" variant="outline" onClick={() => setStep('columns')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <Button
                type="button"
                disabled={connectorMutation.isPending || !canCreateConnector}
                onClick={() => void createFlowConnector().catch(() => undefined)}
              >
                {connectorMutation.isPending ? (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                ) : (
                  <Workflow aria-hidden="true" />
                )}
                {t('createConnector')}
              </Button>
            </div>
          </div>
        ) : null}

        {step === 'complete' ? (
          <div className="mx-auto max-w-xl space-y-4 py-10 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-green-50 text-green-700">
              <Check size={28} aria-hidden="true" />
            </span>
            <Typography as="h2" variant={null} className="text-2xl font-semibold text-slate-900">
              {t('completeTitle')}
            </Typography>
            <p className="text-sm text-slate-600">
              {t('completeDescription', { name: connectorName, table: currentTableNames })}
            </p>
            <Button
              type="button"
              onClick={() => {
                setStep('source');
                setSource(null);
                setConnection(emptyConnection);
                setConnectionIsTested(false);
                setTables([]);
                setSelectedTables([]);
                setColumnsByTable({});
              }}
            >
              {t('startAnother')}
            </Button>
          </div>
        ) : null}
      </div>
      <p className="text-xs text-slate-600">{t('secureCredentials')}</p>
    </section>
  );
}
