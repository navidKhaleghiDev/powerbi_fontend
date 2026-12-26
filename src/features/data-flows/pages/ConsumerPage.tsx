import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Check, LoaderCircle, Pencil, Plus, Trash2, X } from 'lucide-react';
import { createContext, useContext, useId, useMemo, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import {
  createConsumer,
  getDataTypes,
  getConnectorConfig,
  getDatabaseColumns,
  type ConsumerColumnMapping,
  type ConsumerConfig,
  type ConsumerTableConfig,
  type DatabaseCredentials,
  type SuggestedColumn,
} from '@/features/data-flows/api/data-flow-api';
import {
  createConsumerFormSchema,
  createConsumerTablesSchema,
  type ConsumerFormValues,
} from '@/features/data-flows/lib/consumer-form-schema';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';
import { ContentLayout } from '@/shared/ui/templates/content-layout/ContentLayout';

interface EditableMapping extends ConsumerColumnMapping {
  id: string;
}

interface EditableTable extends Omit<ConsumerTableConfig, 'columns'> {
  id: string;
  columns: EditableMapping[];
}

type DatabaseConnection = Omit<DatabaseCredentials, 'username' | 'password'>;

interface ColumnCredentialsContextValue {
  credentials: DatabaseCredentials | null;
  revision: number;
  requestCredentials: () => DatabaseCredentials | null;
  credentialsFields: ReactNode;
}

const ColumnCredentialsContext = createContext<ColumnCredentialsContextValue | null>(null);

const useColumnCredentials = (): ColumnCredentialsContextValue => {
  const context = useContext(ColumnCredentialsContext);
  if (!context) throw new Error('Column credentials context is unavailable');
  return context;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asText = (value: unknown): string =>
  typeof value === 'string' || typeof value === 'number' ? String(value) : '';

const inferSourceDatabaseType = (payload: Record<string, unknown>): string => {
  const explicitType = asText(payload.db_type ?? payload['database.type']);
  if (explicitType) return explicitType;
  const connectorClass = asText(payload['connector.class']).toLowerCase();
  if (connectorClass.includes('postgres')) return 'postgresql';
  if (connectorClass.includes('mysql')) return 'mysql';
  if (connectorClass.includes('sqlserver')) return 'sqlserver';
  if (connectorClass.includes('oracle')) return 'oracle';
  return 'postgresql';
};

const getConnectorDetails = (
  payload: unknown,
): { databaseName: string; tableNames: string[]; connection: DatabaseConnection | null } => {
  if (!isRecord(payload)) return { databaseName: '', tableNames: [], connection: null };
  const config = isRecord(payload.config) ? payload.config : payload;
  const databaseName = asText(config['database.dbname']);
  const tableNames = [
    ...new Set(
      asText(config['table.include.list'])
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
    ),
  ];
  const dbType = asText(payload.db_type ?? config.db_type) || inferSourceDatabaseType(config);
  const host = asText(config['database.hostname'] ?? config.host);
  const configuredPort = Number(config['database.port'] ?? config.port);
  const port = Number.isFinite(configuredPort) && configuredPort > 0 ? configuredPort : 5432;
  const connection =
    dbType && host && databaseName ? { db_type: dbType, host, port, database: databaseName } : null;
  return { databaseName, tableNames, connection };
};

function ColumnCredentialsProvider({
  connection,
  disabled,
  children,
}: {
  connection: DatabaseConnection;
  disabled: boolean;
  children: (context: ColumnCredentialsContextValue) => ReactNode;
}) {
  const t = useTranslations('cdcConnections.consumer');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [credentials, setCredentials] = useState<DatabaseCredentials | null>(null);
  const [revision, setRevision] = useState(0);
  const [showError, setShowError] = useState(false);

  const requestCredentials = (): DatabaseCredentials | null => {
    if (!username.trim() || !password) {
      setShowError(true);
      document
        .getElementById(!username.trim() ? 'consumer-username' : 'consumer-password')
        ?.focus();
      return null;
    }
    const next = { ...connection, username: username.trim(), password };
    setCredentials(next);
    setShowError(false);
    setRevision((current) => current + 1);
    return next;
  };
  const invalidateCredentials = () => {
    setCredentials(null);
    setRevision((current) => current + 1);
  };
  const credentialsFields = (
    <>
      <label>
        <span>{t('username')}</span>
        <Input
          id="consumer-username"
          className="rounded-lg border-slate-200 bg-white text-slate-900 focus-visible:border-blue-600 focus-visible:ring-0 focus-visible:outline-none"
          value={username}
          disabled={disabled}
          autoComplete="username"
          aria-invalid={showError && !username.trim()}
          aria-describedby={showError && !username.trim() ? 'consumer-username-error' : undefined}
          onChange={(event) => {
            setUsername(event.target.value);
            invalidateCredentials();
          }}
        />
        {showError && !username.trim() && (
          <FieldError id="consumer-username-error" className="not-sr-only text-xs text-red-700">
            {t('credentialFieldRequired')}
          </FieldError>
        )}
      </label>
      <label>
        <span>{t('password')}</span>
        <Input
          id="consumer-password"
          type="password"
          className="rounded-lg border-slate-200 bg-white text-slate-900 focus-visible:border-blue-600 focus-visible:ring-0 focus-visible:outline-none"
          value={password}
          disabled={disabled}
          autoComplete="current-password"
          aria-invalid={showError && !password}
          aria-describedby={showError && !password ? 'consumer-password-error' : undefined}
          onChange={(event) => {
            setPassword(event.target.value);
            invalidateCredentials();
          }}
        />
        {showError && !password && (
          <FieldError id="consumer-password-error" className="not-sr-only text-xs text-red-700">
            {t('credentialFieldRequired')}
          </FieldError>
        )}
      </label>
    </>
  );
  const value = { credentials, revision, requestCredentials, credentialsFields };

  return (
    <ColumnCredentialsContext.Provider value={value}>
      {children(value)}
    </ColumnCredentialsContext.Provider>
  );
}

const newMapping = (): EditableMapping => ({
  id: createId(),
  source: '',
  target: '',
  type: '',
});

const newTable = (sourceTable = ''): EditableTable => ({
  id: createId(),
  source_table: sourceTable,
  target_table: '',
  columns: [newMapping()],
  order_by: [],
});

function isEmptyTableMapping(table: EditableTable): boolean {
  return (
    !table.target_table.trim() &&
    table.order_by.length === 0 &&
    table.columns.every((column) => !column.source && !column.target && !column.type)
  );
}

const clickHouseType = (column: SuggestedColumn): string => column.consumer_type ?? '';
const columnRelationship = (
  column: SuggestedColumn | undefined,
): Pick<
  ConsumerColumnMapping,
  'constraint_key' | 'related_table' | 'related_column' | 'relation_type'
> =>
  column?.relation_type === 'foreign_key'
    ? {
        constraint_key: column.constraint_key,
        related_table: column.related_table,
        related_column: column.related_column,
        relation_type: 'foreign_key',
      }
    : {};

const targetTableNames = (sources: string[]): Map<string, string> => {
  const used = new Set<string>();
  return new Map(
    sources.map((source) => {
      const raw =
        source
          .split('.')
          .at(-1)
          ?.replace(/[^A-Za-z0-9_]/g, '_') || 'table';
      const base = /^[A-Za-z_]/.test(raw) ? raw : `table_${raw}`;
      let target = base.slice(0, 90);
      let suffix = 2;
      while (used.has(target)) target = `${base.slice(0, 86)}_${suffix++}`;
      used.add(target);
      return [source, target];
    }),
  );
};

interface ConsumerTableEditorProps {
  table: EditableTable;
  tableNames: string[];
  connectorName: string;
  onChange: (next: EditableTable) => void;
}

function ConsumerTableEditor({
  table,
  tableNames,
  connectorName,
  onChange,
}: ConsumerTableEditorProps) {
  const t = useTranslations('cdcConnections.consumer');
  const typeListId = useId();
  const { credentials, revision, requestCredentials } = useColumnCredentials();
  const dataTypes = useQuery({
    queryKey: ['database-data-types', 'clickhouse'],
    queryFn: () => getDataTypes('clickhouse'),
    staleTime: 300_000,
  });
  const columnsQuery = useQuery({
    queryKey: ['consumer-source-columns', connectorName, table.source_table, revision],
    queryFn: () => {
      if (!credentials) throw new Error('Database credentials are required');
      return getDatabaseColumns(credentials, table.source_table);
    },
    enabled: Boolean(table.source_table && credentials),
  });
  const availableColumns = columnsQuery.data?.columns ?? [];
  const targets = [...new Set(table.columns.map((column) => column.target.trim()).filter(Boolean))];

  const updateColumn = (index: number, patch: Partial<ConsumerColumnMapping>) =>
    onChange({
      ...table,
      columns: table.columns.map((column, columnIndex) =>
        columnIndex === index ? { ...column, ...patch } : column,
      ),
    });

  return (
    <section className="grid gap-5 text-text-primary">
      <Typography as="h3" variant={null} className="text-sm font-semibold">
        {t('table')}
      </Typography>
      <div className="grid gap-4 sm:grid-cols-2 [&>label]:grid [&>label]:gap-2 [&>label]:text-sm [&>label]:font-medium [&>label]:text-text-secondary">
        <label>
          <span>{t('sourceTable')}</span>
          <SelectField
            value={table.source_table}
            onValueChange={(selectedValue) => {
              onChange({
                ...table,
                source_table: selectedValue,
                columns: [newMapping()],
                order_by: [],
              });
              if (selectedValue && !credentials) requestCredentials();
            }}
          >
            <SelectOption value="">{t('chooseTable')}</SelectOption>
            {tableNames.map((name) => (
              <SelectOption key={name} value={name}>
                {name}
              </SelectOption>
            ))}
          </SelectField>
        </label>
        <label>
          <span>{t('targetTable')}</span>
          <Input
            value={table.target_table}
            onChange={(event) => onChange({ ...table, target_table: event.target.value })}
            placeholder={t('targetTablePlaceholder')}
          />
        </label>
      </div>
      {table.source_table && !credentials && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-(--workspace-radius-card) border border-gray-300 px-3 py-2.5 [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-raised) [body.workspace-canvas_&]:text-(--night-text)">
          <p className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)">
            {t('credentialsRequired')}
          </p>
          <Button type="button" variant="outline" size="sm" onClick={requestCredentials}>
            {t('enterCredentials')}
          </Button>
        </div>
      )}
      {columnsQuery.isFetching && (
        <p className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          {t('loadingColumns')}
        </p>
      )}
      {columnsQuery.isError && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          <p>{t('columnsError')}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void columnsQuery.refetch()}
          >
            {t('retryColumns')}
          </Button>
        </div>
      )}
      {table.source_table && credentials && !columnsQuery.isFetching && !columnsQuery.isError && (
        <div className="grid gap-3 border-t border-border-subtle pt-5">
          <Typography as="h4" variant={null} className="text-sm font-semibold">
            {t('columns')}
          </Typography>
          {table.columns.map((column, index) => (
            <div
              className="grid gap-3 rounded-lg border border-border-subtle bg-surface-muted p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] sm:items-end"
              key={column.id}
            >
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-text-secondary">
                <span>{t('sourceColumn')}</span>
                <SelectField
                  aria-label={t('sourceColumn')}
                  value={column.source}
                  onValueChange={(selectedValue) => {
                    const selected = availableColumns.find(
                      (item) => item.column_name === selectedValue,
                    );
                    onChange({
                      ...table,
                      columns: table.columns.map((item, position) =>
                        position === index
                          ? {
                              id: item.id,
                              source: selectedValue,
                              target: selectedValue,
                              type: selected ? clickHouseType(selected) : item.type,
                              ...columnRelationship(selected),
                            }
                          : item,
                      ),
                    });
                  }}
                >
                  <SelectOption value="">{t('chooseColumn')}</SelectOption>
                  {availableColumns.map((item) => (
                    <SelectOption key={item.column_name} value={item.column_name}>
                      {item.column_name}
                    </SelectOption>
                  ))}
                </SelectField>
              </label>
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-text-secondary">
                <span>{t('targetColumn')}</span>
                <Input
                  aria-label={t('targetColumn')}
                  value={column.target}
                  onChange={(event) => updateColumn(index, { target: event.target.value })}
                  placeholder={t('targetColumnPlaceholder')}
                />
              </label>
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-text-secondary">
                <span>{t('columnType')}</span>
                <Input
                  aria-label={t('columnType')}
                  value={column.type}
                  list={typeListId}
                  onChange={(event) => updateColumn(index, { type: event.target.value })}
                  placeholder={t('columnTypePlaceholder')}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="consumer-map-remove-column self-end text-text-secondary"
                aria-label={t('removeColumn')}
                title={t('removeColumn')}
                onClick={() => {
                  const columns = table.columns.filter((_, columnIndex) => columnIndex !== index);
                  const remainingTargets = new Set(
                    columns.map((item) => item.target.trim()).filter(Boolean),
                  );
                  onChange({
                    ...table,
                    columns,
                    order_by: table.order_by.filter((target) => remainingTargets.has(target)),
                  });
                }}
              >
                <X aria-hidden="true" />
              </Button>
              {column.relation_type === 'foreign_key' &&
                column.related_table &&
                column.related_column && (
                  <small
                    className="col-span-full text-start text-[0.73rem] text-[#6991c5] [direction:ltr]"
                    title={column.constraint_key}
                  >
                    {t('relationHint', {
                      table: column.related_table,
                      column: column.related_column,
                    })}
                  </small>
                )}
            </div>
          ))}
          <datalist id={typeListId}>
            {dataTypes.data?.map((type) => (
              <option key={type.value} value={type.value} label={type.name} />
            ))}
          </datalist>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-self-start"
            onClick={() => onChange({ ...table, columns: [...table.columns, newMapping()] })}
          >
            <Plus aria-hidden="true" />
            {t('addColumn')}
          </Button>
          {targets.length > 0 && (
            <fieldset className="flex flex-wrap gap-x-4 gap-y-3 rounded-lg border border-border-subtle px-4 py-3 [&>label]:inline-flex [&>label]:items-center [&>label]:gap-2 [&>label]:text-sm [&>label]:text-text-secondary [&>legend]:px-1 [&>legend]:text-xs [&>legend]:font-medium [&>legend]:text-text-secondary">
              <legend>{t('orderBy')}</legend>
              {targets.map((target) => (
                <label key={target}>
                  <Checkbox
                    checked={table.order_by.includes(target)}
                    onCheckedChange={() =>
                      onChange({
                        ...table,
                        order_by: table.order_by.includes(target)
                          ? table.order_by.filter((value) => value !== target)
                          : [...table.order_by, target],
                      })
                    }
                  />
                  <span>{target}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>
      )}
    </section>
  );
}

export function CreateConsumerPage() {
  const { connectorName } = useParams({ from: '/$locale/cdc-connections/$connectorName/consumer' });
  const locale = useLocale();
  const isPersian = locale === 'fa';
  const t = useTranslations('cdcConnections.consumer');
  const {
    register: registerConsumer,
    handleSubmit: handleConsumerSubmit,
    control: consumerControl,
    formState: { errors: consumerErrors },
  } = useForm<ConsumerFormValues>({
    resolver: zodResolver(createConsumerFormSchema(t('validationError'))),
    defaultValues: { topicPrefix: 'bi' },
  });
  const topicPrefix = useWatch({ control: consumerControl, name: 'topicPrefix' });
  const [tables, setTables] = useState<EditableTable[]>([]);
  const [tableDraft, setTableDraft] = useState<EditableTable | null>(null);
  const [draftError, setDraftError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState<'details' | 'mapping'>('details');
  const configQuery = useQuery({
    queryKey: ['cdc-connector-config', connectorName],
    queryFn: () => getConnectorConfig(connectorName),
    retry: false,
  });
  const connectorDetails = useMemo(() => getConnectorDetails(configQuery.data), [configQuery.data]);
  const reviewTypes = tables.reduce(
    (count, table) => count + table.columns.filter((column) => !column.type.trim()).length,
    0,
  );
  const reviewKeys = tables.filter(
    (table) => table.columns.length > 0 && table.order_by.length === 0,
  ).length;
  const createMutation = useMutation({ mutationFn: createConsumer });
  const [bulkProgress, setBulkProgress] = useState(0);
  const [bulkMappingEnabled, setBulkMappingEnabled] = useState(false);
  const bulkMapping = useMutation({
    mutationFn: async (credentials: DatabaseCredentials): Promise<EditableTable[]> => {
      const sources = connectorDetails.tableNames;
      const targets = targetTableNames(sources);
      const existing = new Set(
        tables.filter((table) => !isEmptyTableMapping(table)).map((table) => table.source_table),
      );
      const missing = sources.filter((source) => !existing.has(source));
      const mapped: EditableTable[] = [];
      setBulkProgress(sources.length - missing.length);
      for (const source of missing) {
        const { columns } = await getDatabaseColumns(credentials, source);
        const primaryKeys = columns.filter(
          (column) =>
            column.is_primary &&
            clickHouseType(column) &&
            !/^Nullable\(/i.test(clickHouseType(column)),
        );
        mapped.push({
          id: createId(),
          source_table: source,
          target_table: targets.get(source) ?? source,
          columns: columns.map((column) => ({
            id: createId(),
            source: column.column_name,
            target: column.column_name,
            type: clickHouseType(column),
            ...columnRelationship(column),
          })),
          order_by: primaryKeys.map((column) => column.column_name),
        });
        setBulkProgress(sources.length - missing.length + mapped.length);
      }
      return mapped;
    },
  });

  const submit = async ({ topicPrefix }: ConsumerFormValues) => {
    setError('');
    const parsedTables = createConsumerTablesSchema(t('validationError')).safeParse(tables);
    if (!parsedTables.success) {
      setError(t('validationError'));
      return;
    }
    for (const table of parsedTables.data) {
      for (const column of table.columns) {
        if (column.relation_type !== 'foreign_key') continue;
        if (!column.constraint_key || !column.related_table || !column.related_column) {
          setError(t('relationMetadataIncomplete'));
          return;
        }
        const related = parsedTables.data.find(
          (item) => item.source_table === column.related_table,
        );
        if (!related?.columns.some((item) => item.source === column.related_column)) {
          setError(
            t('relationMappingRequired', {
              table: column.related_table ?? '',
              column: column.related_column ?? '',
            }),
          );
          return;
        }
      }
    }
    const payload: ConsumerConfig = {
      db_type: 'clickhouse',
      'topic.prefix': topicPrefix,
      tables: parsedTables.data.map(({ source_table, target_table, columns, order_by }) => ({
        source_table,
        target_table: target_table.trim(),
        columns: columns.map(
          ({
            source,
            target,
            type,
            constraint_key,
            related_table,
            related_column,
            relation_type,
          }) => ({
            source,
            target,
            type,
            ...(relation_type === 'foreign_key' && constraint_key && related_table && related_column
              ? { constraint_key, related_table, related_column, relation_type }
              : {}),
          }),
        ),
        order_by,
      })),
    };
    try {
      await createMutation.mutateAsync(payload);
      setSuccess(true);
    } catch {
      setError(t('createError'));
    }
  };

  return (
    <div dir={isPersian ? 'rtl' : 'ltr'} className="consumer-setup-page min-h-full bg-[#f5f8fc]">
      <header className="flex min-h-16 items-center border-b border-border-subtle bg-surface-info-subtle px-5 sm:px-7">
        <Link
          to="/$locale/cdc-connections"
          params={{ locale }}
          aria-label={t('back')}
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
        <ContentLayout className="flex-1 items-stretch xl:grid-cols-[minmax(0,1fr)_19.5rem] xl:grid-rows-[auto_minmax(0,1fr)]">
          <ContentLayout.Stepper className="col-span-full px-4 py-3.5 sm:px-5">
            <ol className="flex w-full items-start" aria-label={t('setupSteps')}>
              {(['details', 'mapping'] as const).map((item, index) => {
                const reached = item === 'details' || step === 'mapping';
                return (
                  <li key={item} className="flex min-w-0 flex-1 items-start last:flex-none">
                    <button
                      type="button"
                      disabled={
                        item === 'mapping' || bulkMapping.isPending || createMutation.isPending
                      }
                      onClick={() => setStep('details')}
                      aria-current={step === item ? 'step' : undefined}
                      className="flex shrink-0 flex-col items-center gap-1 rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-default"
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
                        className={`max-w-32 text-center text-xs ${step === item ? 'font-semibold text-text-primary' : 'text-text-tertiary'}`}
                      >
                        {t(`step.${item}`)}
                      </span>
                    </button>
                    {index === 0 && (
                      <span
                        aria-hidden="true"
                        className={`mx-3 mt-2.5 h-px flex-1 ${step === 'mapping' ? 'bg-blue-600' : 'bg-divider-default'}`}
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </ContentLayout.Stepper>
          <ContentLayout.MainContent
            className="min-h-0"
            title={step === 'details' ? t('step.details') : t('step.mapping')}
            description={
              step === 'details'
                ? t('description', { name: connectorName })
                : t('mappingDescription')
            }
          >
            <ContentLayout.MainContent.Body className="flex-1 p-5 md:p-6">
              {configQuery.isPending ? (
                <p className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)">
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                  {t('loadingSource')}
                </p>
              ) : configQuery.isError ? (
                <p
                  className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]"
                  role="alert"
                >
                  {t('configError')}
                </p>
              ) : !connectorDetails.databaseName || !connectorDetails.tableNames.length ? (
                <p
                  className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]"
                  role="alert"
                >
                  {t('tableListError')}
                </p>
              ) : !connectorDetails.connection ? (
                <p
                  className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]"
                  role="alert"
                >
                  {t('configError')}
                </p>
              ) : success ? (
                <div
                  className="mx-0 my-6 inline-flex items-center gap-2 text-[13px] text-[color:var(--color-success-700,#646464)]"
                  role="status"
                >
                  <Check aria-hidden="true" />
                  {t('created')}
                </div>
              ) : (
                <ColumnCredentialsProvider
                  connection={connectorDetails.connection}
                  disabled={bulkMapping.isPending}
                >
                  {({ credentials, requestCredentials, credentialsFields }) => (
                    <form
                      id="consumer-setup-form"
                      className="mt-5 grid gap-4.5 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [body.workspace-canvas_&>label]:text-(--night-muted)"
                      noValidate
                      onSubmit={handleConsumerSubmit((values) => {
                        if (tableDraft) return;
                        if (step === 'details') {
                          if (credentials || requestCredentials()) setStep('mapping');
                          return;
                        }
                        void submit(values);
                      })}
                    >
                      {step === 'details' && (
                        <div className="grid grid-cols-2 gap-3 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [@media(max-width:640px)]:grid-cols-1 [body.workspace-canvas_&>label]:text-(--night-muted)">
                          <label>
                            <span>{t('database')}</span>
                            <Input
                              className="rounded-lg border-slate-200 bg-white text-slate-900 focus-visible:border-blue-600 focus-visible:ring-0 focus-visible:outline-none"
                              value={connectorDetails.databaseName}
                              readOnly
                            />
                          </label>
                          <label>
                            <span>{t('topicPrefix')}</span>
                            <Input
                              className="rounded-lg border-slate-200 bg-white text-slate-900 placeholder:text-slate-500 focus-visible:border-blue-600 focus-visible:ring-0 focus-visible:outline-none"
                              aria-invalid={!!consumerErrors.topicPrefix}
                              aria-describedby={
                                consumerErrors.topicPrefix
                                  ? 'consumer-topic-prefix-error'
                                  : undefined
                              }
                              {...registerConsumer('topicPrefix')}
                            />
                            <FieldError id="consumer-topic-prefix-error">
                              {consumerErrors.topicPrefix?.message}
                            </FieldError>
                          </label>
                          {credentialsFields}
                        </div>
                      )}
                      {step === 'mapping' && (
                        <>
                          <section
                            className="rounded-lg border border-border-subtle bg-surface-default p-4"
                            aria-labelledby="consumer-bulk-heading"
                          >
                            <h3
                              id="consumer-bulk-heading"
                              className="text-sm font-semibold text-text-primary"
                            >
                              {t('bulkMappingTitle')}
                            </h3>
                            <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm text-text-primary">
                              <Checkbox
                                checked={bulkMappingEnabled}
                                disabled={bulkMapping.isPending}
                                onCheckedChange={(checked) => {
                                  if (checked !== true) {
                                    setBulkMappingEnabled(false);
                                    return;
                                  }
                                  setError('');
                                  const currentCredentials = credentials ?? requestCredentials();
                                  if (!currentCredentials) return;
                                  void bulkMapping
                                    .mutateAsync(currentCredentials)
                                    .then((mapped) => {
                                      setTables((current) => {
                                        const next = [...current];
                                        for (const table of mapped) {
                                          const matching = next.filter(
                                            (item) => item.source_table === table.source_table,
                                          );
                                          if (matching.some((item) => !isEmptyTableMapping(item)))
                                            continue;
                                          const index = next.findIndex(
                                            (item) => item.source_table === table.source_table,
                                          );
                                          if (index >= 0) next[index] = table;
                                          else next.push(table);
                                        }
                                        return next;
                                      });
                                      setBulkMappingEnabled(true);
                                    })
                                    .catch((cause: unknown) =>
                                      setError(
                                        cause instanceof Error ? cause.message : t('bulkError'),
                                      ),
                                    );
                                }}
                              />
                              <span className="grid gap-1">
                                <span className="font-medium">
                                  {t('mapAllTables', { count: connectorDetails.tableNames.length })}
                                </span>
                                <span className="text-xs text-text-secondary">
                                  {t('bulkMappingHint')}
                                </span>
                              </span>
                            </label>
                            {bulkMapping.isPending && (
                              <p
                                className="mt-3 flex items-center gap-2 text-xs text-text-secondary"
                                role="status"
                              >
                                <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                                {t('mappingAllProgress', {
                                  done: bulkProgress,
                                  total: connectorDetails.tableNames.length,
                                })}
                              </p>
                            )}
                          </section>
                          {(reviewTypes > 0 || reviewKeys > 0) && (
                            <p
                              className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)"
                              role="status"
                            >
                              {t('mappingReview', { columns: reviewTypes, tables: reviewKeys })}
                            </p>
                          )}
                          <section
                            className="overflow-hidden rounded-lg border border-border-subtle bg-surface-default"
                            aria-labelledby="consumer-tables-heading"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
                              <h3
                                id="consumer-tables-heading"
                                className="text-sm font-semibold text-text-primary"
                              >
                                {t('mappedTablesTitle')}
                              </h3>
                            </div>
                            <div className="max-h-[28rem] overflow-auto">
                              <table className="w-full text-start text-sm">
                                <thead className="sticky top-0 bg-surface-muted text-xs text-text-secondary">
                                  <tr>
                                    <th scope="col" className="px-4 py-3 text-start">
                                      {t('sourceTable')}
                                    </th>
                                    <th scope="col" className="px-4 py-3 text-start">
                                      {t('targetTable')}
                                    </th>
                                    <th scope="col" className="px-4 py-3 text-start">
                                      {t('columns')}
                                    </th>
                                    <th scope="col" className="px-4 py-3 text-end">
                                      <span className="sr-only">{t('tableActions')}</span>
                                    </th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-border-subtle">
                                  {tables.map((table) => (
                                    <tr key={table.id} className="hover:bg-surface-muted">
                                      <td className="px-4 py-3 font-medium text-text-primary">
                                        <span dir="ltr" className="inline-block break-all">
                                          {table.source_table || '—'}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-text-secondary">
                                        <span dir="ltr" className="inline-block break-all">
                                          {table.target_table || '—'}
                                        </span>
                                      </td>
                                      <td className="px-4 py-3 text-text-secondary">
                                        {t('mappedColumnsCount', {
                                          count: table.columns.filter((column) => column.source)
                                            .length,
                                        })}
                                      </td>
                                      <td className="px-4 py-3">
                                        <div className="flex justify-end gap-1">
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="consumer-map-edit"
                                            disabled={bulkMapping.isPending}
                                            onClick={() => {
                                              setDraftError('');
                                              setTableDraft(structuredClone(table));
                                            }}
                                            aria-label={t('editNamedTable', {
                                              name: table.source_table,
                                            })}
                                          >
                                            <Pencil size={16} aria-hidden="true" />
                                          </Button>
                                          <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            className="consumer-map-delete"
                                            disabled={bulkMapping.isPending}
                                            onClick={() => {
                                              setBulkMappingEnabled(false);
                                              setTables((current) =>
                                                current.filter((item) => item.id !== table.id),
                                              );
                                            }}
                                            aria-label={t('removeNamedTable', {
                                              name: table.source_table,
                                            })}
                                          >
                                            <Trash2 size={16} aria-hidden="true" />
                                          </Button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                  <tr>
                                    <td
                                      colSpan={4}
                                      className={tables.length ? 'p-2' : 'px-4 py-8 text-center'}
                                    >
                                      {!tables.length && (
                                        <p className="mb-3 text-sm text-text-secondary">
                                          {t('noMappedTables')}
                                        </p>
                                      )}
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        className={
                                          tables.length
                                            ? 'consumer-map-add w-full justify-start'
                                            : 'consumer-map-add'
                                        }
                                        disabled={bulkMapping.isPending}
                                        onClick={() => {
                                          if (!credentials && !requestCredentials()) return;
                                          setDraftError('');
                                          setTableDraft(newTable());
                                        }}
                                      >
                                        <Plus aria-hidden="true" />
                                        {t('addTable')}
                                      </Button>
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </section>
                          <Dialog
                            open={tableDraft !== null}
                            onClose={() => {
                              setTableDraft(null);
                              setDraftError('');
                            }}
                            className="consumer-mapping-dialog w-[min(60rem,calc(100vw-32px))]"
                            describedBy="consumer-mapping-description"
                          >
                            <header>
                              <div>
                                <DialogTitle className="text-lg font-semibold text-text-primary">
                                  {tables.some((table) => table.id === tableDraft?.id)
                                    ? t('editTable')
                                    : t('addTable')}
                                </DialogTitle>
                                <p
                                  id="consumer-mapping-description"
                                  className="mt-1 text-sm text-text-secondary"
                                >
                                  {t('tableDialogHelp')}
                                </p>
                              </div>
                            </header>
                            <div className="min-h-0 flex-1 overflow-y-auto pe-1">
                              {tableDraft && (
                                <ConsumerTableEditor
                                  table={tableDraft}
                                  tableNames={connectorDetails.tableNames}
                                  connectorName={connectorName}
                                  onChange={(next) => {
                                    setDraftError('');
                                    setTableDraft(next);
                                  }}
                                />
                              )}
                              {draftError && (
                                <p
                                  className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                                  role="alert"
                                >
                                  {draftError}
                                </p>
                              )}
                            </div>
                            <footer className="shrink-0 border-t border-border-subtle pt-4">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                  setTableDraft(null);
                                  setDraftError('');
                                }}
                              >
                                {t('cancel')}
                              </Button>
                              <Button
                                type="button"
                                onClick={() => {
                                  if (!tableDraft) return;
                                  if (
                                    !createConsumerTablesSchema(
                                      t('tableValidationError'),
                                    ).safeParse([tableDraft]).success
                                  ) {
                                    setDraftError(t('tableValidationError'));
                                    return;
                                  }
                                  const previous = tables.find(
                                    (table) => table.id === tableDraft.id,
                                  );
                                  if (
                                    !previous ||
                                    previous.source_table !== tableDraft.source_table
                                  )
                                    setBulkMappingEnabled(false);
                                  setTables((current) =>
                                    previous
                                      ? current.map((item) =>
                                          item.id === tableDraft.id ? tableDraft : item,
                                        )
                                      : [...current, tableDraft],
                                  );
                                  setTableDraft(null);
                                  setDraftError('');
                                }}
                              >
                                {t('saveTable')}
                              </Button>
                            </footer>
                          </Dialog>
                          {error && (
                            <p
                              className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]"
                              role="alert"
                            >
                              {error}
                            </p>
                          )}
                        </>
                      )}
                    </form>
                  )}
                </ColumnCredentialsProvider>
              )}
            </ContentLayout.MainContent.Body>
          </ContentLayout.MainContent>
          <ContentLayout.PreviewSidebar
            title={t('summary.title')}
            className="xl:static xl:h-full xl:self-stretch"
          >
            <ContentLayout.PreviewItem title={t('summary.connection')}>
              <dl className="space-y-3 text-xs">
                {[
                  [t('summary.connector'), connectorName],
                  [t('database'), connectorDetails.databaseName],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-text-secondary">{label}</dt>
                    <dd
                      className="m-0 min-w-0 text-end font-medium break-all text-text-primary"
                      dir="auto"
                    >
                      {value || '—'}
                    </dd>
                  </div>
                ))}
              </dl>
            </ContentLayout.PreviewItem>
            <ContentLayout.PreviewItem title={t('summary.mapping')}>
              <dl className="space-y-3 text-xs">
                {[
                  [t('topicPrefix'), topicPrefix],
                  [t('summary.availableTables'), String(connectorDetails.tableNames.length)],
                  [t('summary.mappedTables'), String(tables.length)],
                ].map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-3">
                    <dt className="text-text-secondary">{label}</dt>
                    <dd
                      className="m-0 min-w-0 text-end font-medium break-all text-text-primary"
                      dir="auto"
                    >
                      {value || '—'}
                    </dd>
                  </div>
                ))}
              </dl>
            </ContentLayout.PreviewItem>
          </ContentLayout.PreviewSidebar>
        </ContentLayout>
        <footer className="sticky bottom-0 z-20 flex flex-wrap items-center justify-end gap-3 rounded-lg border border-border-subtle bg-surface-default px-5 py-3">
          {step === 'mapping' ? (
            <Button
              type="button"
              variant="outline"
              disabled={bulkMapping.isPending || createMutation.isPending}
              onClick={() => setStep('details')}
            >
              {t('footerBack')}
            </Button>
          ) : (
            <Link
              to="/$locale/cdc-connections"
              params={{ locale }}
              className="inline-flex min-h-10 items-center rounded-md border border-button-secondary-border-default px-5 text-sm font-medium text-button-secondary-text-default hover:bg-button-secondary-bg-hover"
            >
              {t('footerBack')}
            </Link>
          )}
          {!success && (
            <Button
              type="submit"
              form="consumer-setup-form"
              disabled={
                configQuery.isPending ||
                configQuery.isError ||
                !connectorDetails.connection ||
                !connectorDetails.databaseName ||
                !connectorDetails.tableNames.length ||
                createMutation.isPending ||
                bulkMapping.isPending ||
                (step === 'mapping' && (!tables.length || tableDraft !== null))
              }
            >
              {createMutation.isPending && (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              )}
              {step === 'details' ? t('footerNext') : t('footerCreate')}
            </Button>
          )}
        </footer>
      </section>
    </div>
  );
}
