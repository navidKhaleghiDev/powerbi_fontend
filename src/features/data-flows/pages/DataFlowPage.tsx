import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Check, Database, LoaderCircle, RefreshCw } from 'lucide-react';
import { useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries } from '@/app/query-client';
import {
  createConnector,
  getDatabaseColumns,
  getDatabaseTables,
  getDatabaseTypes,
  testDatabaseConnection,
  type DatabaseCredentials,
  type DatabaseTable,
  type DatabaseType,
} from '@/features/data-flows/api/data-flow-api';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

type Step = 'source' | 'tables' | 'connector';
const steps: Step[] = ['source', 'tables', 'connector'];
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
  database: 'Names',
  username: 'User',
  password: 'Password',
  connectorName: 'name',
  topicPrefix: 'topic.prefix',
  slotName: 'slot.name',
  publicationName: 'publication.name',
} as const;

export function DataFlowPage() {
  const t = useTranslations('dataFlow');
  const locale = useLocale();
  const navigate = useNavigate();
  const isPersian = locale === 'fa';
  const [step, setStep] = useState<Step>('source');
  const [source, setSource] = useState<DatabaseType | null>(null);
  const [connection, setConnection] = useState<DatabaseCredentials>(emptyConnection);
  const [connectionIsTested, setConnectionIsTested] = useState(false);
  const [tablesLoaded, setTablesLoaded] = useState(false);
  const [connectorReached, setConnectorReached] = useState(false);
  const [tables, setTables] = useState<DatabaseTable[]>([]);
  const [tableSearch, setTableSearch] = useState('');
  const [visibleTableCount, setVisibleTableCount] = useState(20);
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [selectedTables, setSelectedTables] = useState<DatabaseTable[]>([]);
  const [inspectedTable, setInspectedTable] = useState<string | null>(null);
  const [confirmExit, setConfirmExit] = useState(false);
  const [connectorName, setConnectorName] = useState('');
  const [topicPrefix, setTopicPrefix] = useState('');
  const [tableIncludeList, setTableIncludeList] = useState('');
  const [slotName, setSlotName] = useState('');
  const [publicationName, setPublicationName] = useState('');
  const [databaseEncrypt, setDatabaseEncrypt] = useState(true);
  const [trustServerCertificate, setTrustServerCertificate] = useState(true);
  const typesQuery = useQuery({
    queryKey: ['database-types', 'all'],
    queryFn: async () => {
      const results: DatabaseType[] = [];
      const seenNext = new Set<string>();
      let page = 1;
      let next: string | null;
      do {
        const response = await getDatabaseTypes({
          page,
          category: '',
          search: '',
          ordering: 'db_type',
        });
        results.push(...response.results);
        next = response.next;
        if (next && (seenNext.has(next) || response.results.length === 0)) {
          throw new Error('Unable to load all database types');
        }
        if (next) seenNext.add(next);
        page += 1;
      } while (next);
      return results;
    },
    enabled: step === 'source',
  });
  const testConnectionMutation = useMutation({ mutationFn: testDatabaseConnection });
  const tablesMutation = useMutation({ mutationFn: getDatabaseTables });
  const columnsMutation = useMutation({
    mutationFn: ({ table }: { table: string }) => getDatabaseColumns(connection, table),
  });
  const connectorMutation = useMutation({ mutationFn: createConnector });
  const isSqlServer = connection.db_type.toLowerCase().includes('sqlserver');
  const activeIndex = steps.indexOf(step);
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
    setTablesLoaded(false);
    setConnectorReached(false);
    setSelectedTables([]);
    setConnectorName('');
    setTopicPrefix('');
    setTableIncludeList('');
    setSlotName('');
    setPublicationName('');
  };

  const selectSource = (databaseType: DatabaseType) => {
    if (source?.id === databaseType.id) return;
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
    setSlotName('');
    setPublicationName('');
    setDatabaseEncrypt(true);
    setTrustServerCertificate(true);
    setConnectionIsTested(false);
    setTablesLoaded(false);
    setConnectorReached(false);
    setSelectedTables([]);
  };

  const loadTables = async () => {
    const result = await tablesMutation.mutateAsync(connection);
    setTables(result);
    setTableSearch('');
    setVisibleTableCount(20);
    if (isSqlServer) {
      const defaultNames = new Set(['sls.invoice', 'sls.invoiceitem']);
      const defaultTables = result.filter((table) =>
        defaultNames.has(`${table.schema_name}.${table.table_name}`.toLowerCase()),
      );
      setSelectedTables(defaultTables);
    }
    setTablesLoaded(true);
    setStep('tables');
  };

  const testConnectionAndContinue = async () => {
    setConnectionIsTested(false);
    setTablesLoaded(false);
    await testConnectionMutation.mutateAsync(connection);
    setConnectionIsTested(true);
    await loadTables();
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

  const openTableColumns = (table: string) => {
    setInspectedTable(table);
    columnsMutation.mutate({ table });
  };

  const continueToConnector = () => {
    const firstTable = selectedTables[0];
    if (!firstTable) return;
    if (connectorReached) {
      setStep('connector');
      return;
    }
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
    setConnectorReached(true);
    setStep('connector');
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
    void invalidateQueries(['cdc-connections']);
    toast.success(t('completeTitle'));
    void navigate({ to: '/$locale/cdc-connections', params: { locale } });
  };

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900';
  const filteredTables = tables.filter((table) =>
    `${table.schema_name}.${table.table_name}`
      .toLowerCase()
      .includes(tableSearch.trim().toLowerCase()),
  );
  const visibleTables = filteredTables.slice(0, visibleTableCount);
  const selectedTableNames = new Set(
    selectedTables.map((table) => `${table.schema_name}.${table.table_name}`),
  );
  const selectedFilteredCount = filteredTables.filter((table) =>
    selectedTableNames.has(`${table.schema_name}.${table.table_name}`),
  ).length;
  const allFilteredSelected =
    filteredTables.length > 0 && selectedFilteredCount === filteredTables.length;

  const toggleFilteredTables = () => {
    const filteredNames = new Set(
      filteredTables.map((table) => `${table.schema_name}.${table.table_name}`),
    );
    const next = allFilteredSelected
      ? selectedTables.filter(
          (table) => !filteredNames.has(`${table.schema_name}.${table.table_name}`),
        )
      : [
          ...selectedTables,
          ...filteredTables.filter(
            (table) => !selectedTableNames.has(`${table.schema_name}.${table.table_name}`),
          ),
        ];
    setSelectedTables(next);
    if (isSqlServer) {
      setTableIncludeList(
        next.map((table) => `${table.schema_name}.${table.table_name}`).join(', '),
      );
    }
  };

  const connectionFields = (
    <div className="grid gap-4 sm:grid-cols-2">
      {(['host', 'port', 'database', 'username', 'password'] as const).map((field) => (
        <label key={field} className="space-y-1.5 text-sm font-medium text-slate-900">
          <span>{isSqlServer ? sqlServerInputLabels[field] : inputLabels[field]}</span>
          <Input
            className={inputClass}
            disabled={testConnectionMutation.isPending || tablesMutation.isPending}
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
            <Checkbox
              checked={databaseEncrypt}
              onCheckedChange={(checked) => setDatabaseEncrypt(checked === true)}
            />
            <span>database.encrypt</span>
          </label>
          <label className="flex items-center gap-2 text-sm font-medium text-slate-900">
            <Checkbox
              checked={trustServerCertificate}
              onCheckedChange={(checked) => setTrustServerCertificate(checked === true)}
            />
            <span>database.trustServerCertificate</span>
          </label>
        </>
      ) : null}
    </div>
  );
  const databaseLogos: Record<string, string> = {
    mysql: '/database-icons/mysql.svg',
    postgresql: '/database-icons/postgresql.svg',
    postgres: '/database-icons/postgresql.svg',
    sqlserver: '/database-icons/sqlserver.svg',
    mssql: '/database-icons/sqlserver.svg',
  };

  return (
    <div dir={isPersian ? 'rtl' : 'ltr'} className="min-h-full bg-[#f5f8fc]">
      <header className="flex min-h-16 items-center border-b border-border-subtle bg-surface-info-subtle px-5 sm:px-7">
        <Link
          to="/$locale/cdc-connections"
          params={{ locale }}
          aria-label={t('back')}
          onClick={(event) => {
            if (source) {
              event.preventDefault();
              setConfirmExit(true);
            }
          }}
          className="grid size-8 shrink-0 place-items-center rounded-md text-icon-secondary transition-colors hover:bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand"
        >
          {isPersian ? (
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
          {t('title')}
        </Typography>
      </header>
      <section className="flex min-h-[calc(100dvh-4rem)] w-full flex-col gap-4 p-3 sm:p-4 lg:p-6">
        <ol
          className="flex w-full items-start rounded-xl bg-white px-4 py-3.5 sm:px-5"
          aria-label={t('steps')}
        >
          {steps.map((item, index) => {
            const reached = index <= activeIndex;
            const canNavigate =
              !testConnectionMutation.isPending &&
              !tablesMutation.isPending &&
              !connectorMutation.isPending &&
              (item === 'source' ||
                (item === 'tables' && tablesLoaded && connectionIsTested) ||
                (item === 'connector' &&
                  connectorReached &&
                  selectedTables.length > 0 &&
                  connectionIsTested));
            return (
              <li key={item} className="flex min-w-0 flex-1 items-start last:flex-none">
                <button
                  type="button"
                  disabled={!canNavigate}
                  onClick={() => setStep(item)}
                  className="flex shrink-0 flex-col items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed"
                  aria-current={index === activeIndex ? 'step' : undefined}
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-full border ${reached ? 'border-blue-600 bg-blue-600 text-white' : 'border-border-default bg-surface-default text-icon-secondary'}`}
                  >
                    {reached ? (
                      <Check size={12} strokeWidth={2.5} aria-hidden="true" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-icon-secondary" />
                    )}
                  </span>
                  <span
                    className={`max-w-28 text-center text-[10px] leading-4 ${index === activeIndex ? 'font-semibold text-text-primary' : 'text-text-tertiary'}`}
                  >
                    {t(`step.${item}`)}
                  </span>
                </button>
                {index < steps.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={`mx-3 mt-2.5 h-px flex-1 ${index < activeIndex ? 'bg-blue-600' : 'bg-divider-default'}`}
                  />
                ) : null}
              </li>
            );
          })}
        </ol>
        <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_19.5rem]">
          <div className="min-w-0 rounded-xl border border-border-subtle bg-surface-default p-5 md:p-6">
            {step === 'source' ? (
              <div className="space-y-5">
                <div>
                  <Typography
                    as="h2"
                    variant={null}
                    className="text-xl font-semibold text-slate-900"
                  >
                    {t('sourceTitle')}
                  </Typography>
                  <p className="mt-1 text-sm text-slate-600">{t('sourceHelp')}</p>
                </div>
                {typesQuery.isPending ? (
                  <div className="flex items-center gap-2 py-12 text-sm text-slate-600">
                    <LoaderCircle className="animate-spin" size={18} aria-hidden="true" />
                    {t('loadingTypes')}
                  </div>
                ) : typesQuery.isError ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-300 p-4">
                    <p className="text-sm text-red-700">{t('loadTypesError')}</p>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void typesQuery.refetch()}
                    >
                      <RefreshCw size={15} aria-hidden="true" />
                      {t('retry')}
                    </Button>
                  </div>
                ) : typesQuery.data.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-600">
                    {t('noTypes')}
                  </p>
                ) : (
                  <>
                    <fieldset
                      className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2 xl:grid-cols-3"
                      aria-label={t('sourceTitle')}
                    >
                      {typesQuery.data.map((databaseType) => {
                        const selected = source?.id === databaseType.id;
                        const logo =
                          databaseLogos[databaseType.db_type.toLowerCase()] || databaseType.image;
                        return (
                          <label
                            key={databaseType.id}
                            className={`flex min-h-24 cursor-pointer items-center gap-4 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-blue-500/30 ${selected ? 'border-blue-600 bg-blue-50' : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'}`}
                          >
                            <input
                              type="radio"
                              name="database-type"
                              value={databaseType.id}
                              checked={selected}
                              disabled={
                                testConnectionMutation.isPending || tablesMutation.isPending
                              }
                              onChange={() => selectSource(databaseType)}
                              className="size-4 shrink-0 accent-blue-700"
                            />
                            <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-slate-100 bg-white p-2">
                              {logo ? (
                                <img className="size-full object-contain" src={logo} alt="" />
                              ) : (
                                <Database className="size-7 text-slate-500" aria-hidden="true" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <strong
                                className="block text-sm font-semibold break-all text-slate-900"
                                dir="auto"
                              >
                                {databaseType.db_type}
                              </strong>
                              <span className="mt-1 block text-xs text-slate-500">
                                {databaseType.category}
                              </span>
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  </>
                )}
                {source ? (
                  <section className="space-y-4 border-t border-slate-200 pt-5">
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">
                        {t('connectionTitle')}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {t('connectionHelp', { type: source.db_type })}
                      </p>
                    </div>
                    {connectionFields}
                  </section>
                ) : null}
              </div>
            ) : null}

            {step === 'tables' ? (
              <div className="space-y-5">
                <div>
                  <Typography
                    as="h2"
                    variant={null}
                    className="text-xl font-semibold text-slate-900"
                  >
                    {t('tablesTitle')}
                  </Typography>
                  <p className="mt-1 text-sm text-slate-600">
                    {t('tablesHelp', { database: connection.database })}
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl border border-border-subtle bg-surface-default">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle p-4">
                    <SearchInput
                      className="w-full rounded-lg border-slate-200 bg-white text-slate-900 placeholder:text-slate-500 sm:max-w-xs"
                      value={tableSearch}
                      onChange={(event) => {
                        setTableSearch(event.target.value);
                        setVisibleTableCount(20);
                        if (tableScrollRef.current) tableScrollRef.current.scrollTop = 0;
                      }}
                      placeholder={t('searchTables')}
                      aria-label={t('searchTables')}
                    />
                    <span className="text-sm text-text-secondary">
                      {t('tableResults', { count: filteredTables.length })}
                    </span>
                  </div>
                  <div
                    ref={tableScrollRef}
                    className="max-h-[28rem] overflow-auto"
                    tabIndex={0}
                    aria-label={t('tablesTitle')}
                    onScroll={(event) => {
                      const element = event.currentTarget;
                      if (element.scrollHeight - element.scrollTop - element.clientHeight < 120) {
                        setVisibleTableCount((count) =>
                          Math.min(count + 20, filteredTables.length),
                        );
                      }
                    }}
                  >
                    <table className="w-full text-start text-sm">
                      <thead className="sticky top-0 z-10 bg-surface-muted text-xs text-text-secondary">
                        <tr>
                          <th scope="col" className="w-14 px-4 py-3 text-start">
                            <Checkbox
                              checked={
                                allFilteredSelected
                                  ? true
                                  : selectedFilteredCount > 0
                                    ? 'indeterminate'
                                    : false
                              }
                              disabled={!filteredTables.length}
                              onCheckedChange={toggleFilteredTables}
                              aria-label={t('selectAllFilteredTables')}
                            />
                          </th>
                          <th scope="col" className="px-4 py-3 text-start font-semibold">
                            {t('tableName')}
                          </th>
                          <th scope="col" className="px-4 py-3 text-start font-semibold">
                            {t('tableSchema')}
                          </th>
                          <th scope="col" className="px-4 py-3 text-end font-semibold">
                            {t('columnsAction')}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {visibleTables.map((table) => {
                          const qualifiedName = `${table.schema_name}.${table.table_name}`;
                          const selected = selectedTableNames.has(qualifiedName);
                          return (
                            <tr
                              key={qualifiedName}
                              className={selected ? 'bg-blue-50/60' : 'hover:bg-surface-muted'}
                            >
                              <td className="px-4 py-3">
                                <Checkbox
                                  checked={selected}
                                  onCheckedChange={() => toggleTable(table)}
                                  aria-label={t('selectNamedTable', { name: qualifiedName })}
                                />
                              </td>
                              <td className="px-4 py-3 font-medium text-text-primary">
                                <span dir="ltr" className="inline-block break-all">
                                  {table.table_name}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-text-secondary">
                                <span dir="ltr" className="inline-block break-all">
                                  {table.schema_name}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-end">
                                <button
                                  type="button"
                                  className="rounded text-sm font-medium text-blue-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
                                  onClick={() => openTableColumns(qualifiedName)}
                                  aria-label={t('viewNamedColumns', { name: qualifiedName })}
                                >
                                  {t('columnsAction')}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {!visibleTables.length ? (
                          <tr>
                            <td colSpan={4} className="px-4 py-10 text-center text-text-secondary">
                              {tables.length ? t('noMatchingTables') : t('noTables')}
                            </td>
                          </tr>
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 'connector' ? (
              <div className="space-y-5">
                <div>
                  <Typography
                    as="h2"
                    variant={null}
                    className="text-xl font-semibold text-slate-900"
                  >
                    {t('connectorTitle')}
                  </Typography>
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
              </div>
            ) : null}
          </div>
          <aside
            className="min-w-0 rounded-xl border border-border-subtle bg-surface-default p-4"
            aria-label={t('summary.title')}
          >
            <h2 className="m-0 text-sm font-semibold text-text-primary">{t('summary.title')}</h2>
            <div className="mt-4 flex items-center gap-3 rounded-lg border border-border-subtle p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-white p-1.5">
                {source && (databaseLogos[source.db_type.toLowerCase()] || source.image) ? (
                  <img
                    className="size-full object-contain"
                    src={databaseLogos[source.db_type.toLowerCase()] || source.image}
                    alt=""
                  />
                ) : (
                  <Database className="size-6 text-slate-500" aria-hidden="true" />
                )}
              </span>
              <span
                className="min-w-0 text-sm font-semibold break-all text-text-primary"
                dir="auto"
              >
                {source?.db_type || '—'}
              </span>
              {connectionIsTested ? (
                <span
                  className="relative ms-auto flex size-2.5 shrink-0"
                  role="status"
                  aria-label={t('connectionVerified')}
                >
                  <span
                    className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75 motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  <span
                    className="relative inline-flex size-2.5 rounded-full bg-green-600"
                    aria-hidden="true"
                  />
                </span>
              ) : null}
            </div>
            {[
              {
                title: t('summary.details'),
                rows: [
                  [t('selectedSource'), source?.db_type],
                  [t('fields.host'), connection.host],
                  [t('fields.port'), source ? String(connection.port || '') : ''],
                  [t('fields.database'), connection.database],
                ],
              },
              {
                title: t('summary.tables'),
                rows: [[t('selectedTables'), t('selectedCount', { count: selectedTables.length })]],
              },
              {
                title: t('summary.connector'),
                rows: [
                  [t('fields.connectorName'), connectorName],
                  [t('fields.topicPrefix'), topicPrefix],
                  ...(isSqlServer
                    ? [[t('tableIncludeList'), tableIncludeList]]
                    : [
                        [t('fields.slotName'), slotName],
                        [t('fields.publicationName'), publicationName],
                      ]),
                ],
              },
            ].map(({ title, rows }) => (
              <section key={title} className="mt-4 rounded-lg bg-surface-muted p-3">
                <h3 className="m-0 border-b border-divider-default pb-3 text-xs font-semibold text-text-primary">
                  {title}
                </h3>
                <dl className="mt-3 space-y-3 text-xs">
                  {rows.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3">
                      <dt className="min-w-0 text-text-secondary">{label}</dt>
                      <dd
                        className="m-0 min-w-0 text-end font-medium break-all text-text-primary"
                        dir="auto"
                      >
                        {value || '—'}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </aside>
        </div>
        <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-end gap-3 rounded-lg border border-border-subtle bg-surface-default px-5 py-3">
          {step === 'tables' ? (
            <div className="flex w-full flex-wrap items-center justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setStep('source')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <Button type="button" disabled={!selectedTables.length} onClick={continueToConnector}>
                {t('next')}
                {isPersian ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
              </Button>
            </div>
          ) : null}
          {step === 'connector' ? (
            <div className="flex w-full justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => setStep('tables')}>
                {isPersian ? <ArrowRight aria-hidden="true" /> : <ArrowLeft aria-hidden="true" />}
                {t('back')}
              </Button>
              <Button
                type="button"
                disabled={connectorMutation.isPending || !canCreateConnector}
                onClick={() => void createFlowConnector().catch(() => undefined)}
              >
                {t('submit')}
              </Button>
            </div>
          ) : null}
          {step === 'source' ? (
            <Button
              type="button"
              disabled={
                !source ||
                !canTestConnection ||
                testConnectionMutation.isPending ||
                tablesMutation.isPending
              }
              onClick={() => void testConnectionAndContinue().catch(() => undefined)}
            >
              {testConnectionMutation.isPending || tablesMutation.isPending ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : null}
              {t('continue')}
              {isPersian ? <ArrowLeft aria-hidden="true" /> : <ArrowRight aria-hidden="true" />}
            </Button>
          ) : null}
          {step === 'source' ? (
            <Link
              to="/$locale/cdc-connections"
              params={{ locale }}
              onClick={(event) => {
                if (source) {
                  event.preventDefault();
                  setConfirmExit(true);
                }
              }}
              className="inline-flex min-h-10 items-center rounded-md border border-button-secondary-border-default px-5 text-sm font-medium text-button-secondary-text-default hover:bg-button-secondary-bg-hover"
            >
              {t('back')}
            </Link>
          ) : null}
        </footer>
        <Dialog
          open={confirmExit}
          onClose={() => setConfirmExit(false)}
          describedBy="cdc-exit-description"
          className="w-[min(28rem,calc(100vw-32px))]"
        >
          <DialogTitle className="pe-10 text-lg font-semibold text-text-primary">
            {t('exitTitle')}
          </DialogTitle>
          <p id="cdc-exit-description" className="mt-3 text-sm leading-6 text-text-secondary">
            {t('exitDescription')}
          </p>
          <footer className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setConfirmExit(false)}>
              {t('stay')}
            </Button>
            <Link
              to="/$locale/cdc-connections"
              params={{ locale }}
              className="inline-flex min-h-10 items-center justify-center rounded-md bg-blue-600 px-5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              {t('leave')}
            </Link>
          </footer>
        </Dialog>
        <Dialog
          open={inspectedTable !== null}
          onClose={() => setInspectedTable(null)}
          className="w-4xl max-w-[calc(100vw-2rem)]"
        >
          <DialogTitle className="mb-5 border-b border-border-subtle pe-10 pb-4 text-lg font-semibold text-text-primary">
            {t('columnsForTable', { table: inspectedTable ?? '' })}
          </DialogTitle>
          {columnsMutation.isPending ? (
            <div className="flex items-center gap-2 py-8 text-sm text-text-secondary">
              <LoaderCircle className="animate-spin" aria-hidden="true" />
              {t('loadingColumns')}
            </div>
          ) : columnsMutation.isError ? (
            <div className="space-y-3 py-6 text-sm text-text-secondary" role="alert">
              <p>{t('loadColumnsError')}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => inspectedTable && openTableColumns(inspectedTable)}
              >
                {t('retry')}
              </Button>
            </div>
          ) : (
            <div className="max-h-[60vh] overflow-auto rounded-xl border border-border-subtle bg-surface-default">
              <table className="w-full text-start text-sm">
                <thead className="sticky top-0 z-10 bg-surface-muted text-xs font-semibold text-text-secondary">
                  <tr>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t('columnName')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t('sourceType')}
                    </th>
                    <th scope="col" className="px-4 py-3 text-start">
                      {t('targetType')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {columnsMutation.data?.columns.length ? (
                    columnsMutation.data.columns.map((column) => (
                      <tr
                        key={column.column_name}
                        className="transition-colors hover:bg-surface-muted"
                      >
                        <td className="px-4 py-3 font-medium" dir="auto">
                          {column.column_name}
                        </td>
                        <td className="px-4 py-3 text-text-secondary" dir="auto">
                          {column.data_type}
                        </td>
                        <td className="px-4 py-3 text-text-secondary">
                          {column.consumer_type
                            ? `${column.consumer_type} ${t('suggested')}`
                            : t('manualMapping')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-text-secondary">
                        {t('noColumns')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </Dialog>
      </section>
    </div>
  );
}
