import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useParams } from '@tanstack/react-router';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  LoaderCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { createContext, useContext, useId, useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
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
import {
  createCredentialsSchema,
  type CredentialsValues,
} from '@/features/data-flows/lib/credentials-schema';
import { AppDialog } from '@/shared/components/molecules/app-dialog';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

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
  requestCredentials: () => void;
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
  children,
}: {
  connection: DatabaseConnection;
  children: (context: ColumnCredentialsContextValue) => ReactNode;
}) {
  const t = useTranslations('cdcConnections.consumer');
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CredentialsValues>({
    resolver: zodResolver(createCredentialsSchema(t('validationError'))),
    defaultValues: { username: '', password: '' },
  });
  const [credentials, setCredentials] = useState<DatabaseCredentials | null>(null);
  const [revision, setRevision] = useState(0);
  const requestCredentials = () => setOpen(true);
  const value = useMemo(
    () => ({ credentials, revision, requestCredentials }),
    [credentials, revision],
  );

  const saveCredentials = ({ username, password }: CredentialsValues) => {
    setCredentials({ ...connection, username, password });
    setRevision((current) => current + 1);
    setOpen(false);
    reset();
  };

  return (
    <ColumnCredentialsContext.Provider value={value}>
      {children(value)}
      <AppDialog
        open={open}
        onClose={() => setOpen(false)}
        className="consumer-credentials-dialog w-[min(440px,calc(100vw_-_32px))] rounded-(--workspace-radius-shell) border border-gray-300 bg-white p-[22px] text-gray-900 shadow-[0_24px_80px_#0f172a40] [&_h2]:m-0 [&_h2]:text-[17px] [&_h2]:font-[650] [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-panel) [body.workspace-canvas_&]:text-(--night-text) [body.workspace-canvas_&]:[color-scheme:dark]"
        describedBy="consumer-credentials-description"
      >
        <header className="flex items-center justify-between gap-3 [&>h3]:m-0 [&>h3]:text-base [&>h3]:font-[650]">
          <DialogTitle>{t('credentialsTitle')}</DialogTitle>
        </header>
        <p
          id="consumer-credentials-description"
          className="mx-0 mt-3 mb-0 inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)"
        >
          {t('credentialsDescription')}
        </p>
        <form
          className="mt-4.5 grid gap-3.5 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [body.workspace-canvas_&>label]:text-(--night-muted)"
          noValidate
          onSubmit={handleSubmit(saveCredentials)}
        >
          <label>
            <span>{t('username')}</span>
            <Input
              autoComplete="username"
              aria-invalid={!!errors.username}
              aria-describedby={errors.username ? 'consumerpage-username-error' : undefined}
              {...register('username')}
              autoFocus
            />
            <FieldError id="consumerpage-username-error">{errors.username?.message}</FieldError>
          </label>
          <label>
            <span>{t('password')}</span>
            <Input
              type="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? 'consumerpage-password-error' : undefined}
              {...register('password')}
            />
            <FieldError id="consumerpage-password-error">{errors.password?.message}</FieldError>
          </label>
          <p className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)">
            {t('credentialsMemoryNotice')}
          </p>
          <div className="app-dialog-actions mt-4 flex items-center justify-start gap-2 [direction:ltr]">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit">{t('saveCredentials')}</Button>
          </div>
        </form>
      </AppDialog>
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
  onRemove: () => void;
}

function ConsumerTableEditor({
  table,
  tableNames,
  connectorName,
  onChange,
  onRemove,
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
    <section className="grid gap-3.5 rounded-(--workspace-radius-card) border border-gray-300 bg-gray-100 p-4 [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-raised) [body.workspace-canvas_&]:text-(--night-text)">
      <div className="flex items-center justify-between gap-3 [&>h3]:m-0 [&>h3]:text-base [&>h3]:font-[650]">
        <Typography as="h3" variant={null}>
          {t('table')}
        </Typography>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={t('removeTable')}
          title={t('removeTable')}
          onClick={onRemove}
        >
          <Trash2 aria-hidden="true" />
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [@media(max-width:640px)]:grid-cols-1 [body.workspace-canvas_&>label]:text-(--night-muted)">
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
        <p className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]" role="alert">
          {t('columnsError')}
        </p>
      )}
      {table.source_table && credentials && !columnsQuery.isFetching && !columnsQuery.isError && (
        <div className="grid gap-2.5 [&>h4]:m-0 [&>h4]:text-base [&>h4]:font-[650]">
          <Typography as="h4" variant={null}>
            {t('columns')}
          </Typography>
          {table.columns.map((column, index) => (
            <div
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto] gap-2 [@media(max-width:640px)]:grid-cols-1"
              key={column.id}
            >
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
              <Input
                aria-label={t('targetColumn')}
                value={column.target}
                onChange={(event) => updateColumn(index, { target: event.target.value })}
                placeholder={t('targetColumnPlaceholder')}
              />
              <Input
                aria-label={t('columnType')}
                value={column.type}
                list={typeListId}
                onChange={(event) => updateColumn(index, { type: event.target.value })}
                placeholder={t('columnTypePlaceholder')}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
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
            onClick={() => onChange({ ...table, columns: [...table.columns, newMapping()] })}
          >
            <Plus aria-hidden="true" />
            {t('addColumn')}
          </Button>
          {targets.length > 0 && (
            <fieldset className="mx-0 mt-0.5 mb-0 flex flex-wrap gap-x-4 gap-y-2.5 rounded-(--workspace-radius-card) border border-gray-300 px-3 py-2.5 [&_input]:accent-[#d4d4d8] [&>label]:inline-flex [&>label]:items-center [&>label]:gap-2 [&>label]:text-[13px] [&>label]:text-slate-500 [&>legend]:px-[5px] [&>legend]:py-0 [&>legend]:text-xs [&>legend]:text-slate-500 [body.workspace-canvas_&]:border-(--night-border) [body.workspace-canvas_&]:bg-(--night-raised) [body.workspace-canvas_&]:text-(--night-text) [body.workspace-canvas_&>legend]:text-(--night-muted)">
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

function CompactConsumerTable(props: ConsumerTableEditorProps) {
  const t = useTranslations('cdcConnections.consumer');
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        className="flex min-h-11 w-full justify-between gap-3"
        aria-expanded={expanded}
        onClick={() => setExpanded((current) => !current)}
      >
        <span>
          <bdi>{props.table.source_table}</bdi> → <bdi>{props.table.target_table}</bdi>
        </span>
        <span>{t('mappedColumnsCount', { count: props.table.columns.length })}</span>
        {expanded ? <ChevronUp size={16} aria-hidden /> : <ChevronDown size={16} aria-hidden />}
      </Button>
      {expanded && <ConsumerTableEditor {...props} />}
    </div>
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
    formState: { errors: consumerErrors },
  } = useForm<ConsumerFormValues>({
    resolver: zodResolver(createConsumerFormSchema(t('validationError'))),
    defaultValues: { topicPrefix: 'bi' },
  });
  const [tables, setTables] = useState<EditableTable[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const configQuery = useQuery({
    queryKey: ['cdc-connector-config', connectorName],
    queryFn: () => getConnectorConfig(connectorName),
    retry: false,
  });
  const connectorDetails = useMemo(() => getConnectorDetails(configQuery.data), [configQuery.data]);
  const TableEditor = tables.length > 10 ? CompactConsumerTable : ConsumerTableEditor;
  const reviewTypes = tables.reduce(
    (count, table) => count + table.columns.filter((column) => !column.type.trim()).length,
    0,
  );
  const reviewKeys = tables.filter(
    (table) => table.columns.length > 0 && table.order_by.length === 0,
  ).length;
  const createMutation = useMutation({ mutationFn: createConsumer });
  const [bulkProgress, setBulkProgress] = useState(0);
  const bulkMapping = useMutation({
    mutationFn: async (credentials: DatabaseCredentials): Promise<EditableTable[]> => {
      const sources = connectorDetails.tableNames;
      const targets = targetTableNames(sources);
      const mapped: EditableTable[] = [];
      setBulkProgress(0);
      for (const source of sources) {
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
        setBulkProgress(mapped.length);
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
    <section
      className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-5 md:p-8"
      dir={isPersian ? 'rtl' : 'ltr'}
    >
      <header className="flex items-start gap-3">
        <Link
          to="/$locale/cdc-connections"
          params={{ locale }}
          className="inline-flex size-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-50"
          aria-label={t('back')}
        >
          {isPersian ? (
            <ArrowRight size={17} aria-hidden="true" />
          ) : (
            <ArrowLeft size={17} aria-hidden="true" />
          )}
        </Link>
        <div>
          <p className="text-sm font-medium text-blue-700">{t('pageEyebrow')}</p>
          <Typography as="h1" variant={null} className="mt-1 text-2xl font-semibold text-slate-900">
            {t('title')}
          </Typography>
          <p className="mt-2 text-sm text-slate-600">{t('description', { name: connectorName })}</p>
        </div>
      </header>
      {configQuery.isPending ? (
        <p className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)">
          <LoaderCircle className="animate-spin" aria-hidden="true" />
          {t('loadingSource')}
        </p>
      ) : configQuery.isError ? (
        <p className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]" role="alert">
          {t('configError')}
        </p>
      ) : !connectorDetails.databaseName || !connectorDetails.tableNames.length ? (
        <p className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]" role="alert">
          {t('tableListError')}
        </p>
      ) : !connectorDetails.connection ? (
        <p className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]" role="alert">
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
        <ColumnCredentialsProvider connection={connectorDetails.connection}>
          {({ credentials, requestCredentials }) => (
            <form
              className="mt-5 grid gap-4.5 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [body.workspace-canvas_&>label]:text-(--night-muted)"
              noValidate
              onSubmit={handleConsumerSubmit(submit)}
            >
              <div className="grid grid-cols-2 gap-3 [&>label]:grid [&>label]:gap-1.5 [&>label]:text-[13px] [&>label]:text-slate-500 [@media(max-width:640px)]:grid-cols-1 [body.workspace-canvas_&>label]:text-(--night-muted)">
                <label>
                  <span>{t('database')}</span>
                  <Input value={connectorDetails.databaseName} readOnly />
                </label>
                <label>
                  <span>{t('topicPrefix')}</span>
                  <Input
                    aria-invalid={!!consumerErrors.topicPrefix}
                    aria-describedby={
                      consumerErrors.topicPrefix ? 'consumer-topic-prefix-error' : undefined
                    }
                    {...registerConsumer('topicPrefix')}
                  />
                  <FieldError id="consumer-topic-prefix-error">
                    {consumerErrors.topicPrefix?.message}
                  </FieldError>
                </label>
              </div>
              {(reviewTypes > 0 || reviewKeys > 0) && (
                <p
                  className="inline-flex items-center gap-2 text-[13px] text-slate-500 [body.workspace-canvas_&]:text-(--night-muted)"
                  role="status"
                >
                  {t('mappingReview', { columns: reviewTypes, tables: reviewKeys })}
                </p>
              )}
              {tables.map((table) => (
                <TableEditor
                  key={table.id}
                  table={table}
                  tableNames={connectorDetails.tableNames}
                  connectorName={connectorName}
                  onChange={(next) =>
                    setTables((current) =>
                      current.map((item) => (item.id === next.id ? next : item)),
                    )
                  }
                  onRemove={() =>
                    setTables((current) => current.filter((item) => item.id !== table.id))
                  }
                />
              ))}
              <Button
                type="button"
                variant="outline"
                disabled={bulkMapping.isPending}
                onClick={() => {
                  setError('');
                  if (!credentials) {
                    requestCredentials();
                    return;
                  }
                  void bulkMapping
                    .mutateAsync(credentials)
                    .then(setTables)
                    .catch((cause: unknown) =>
                      setError(cause instanceof Error ? cause.message : t('bulkError')),
                    );
                }}
              >
                {bulkMapping.isPending && (
                  <LoaderCircle className="animate-spin" aria-hidden="true" />
                )}
                {bulkMapping.isPending
                  ? t('mappingAllProgress', {
                      done: bulkProgress,
                      total: connectorDetails.tableNames.length,
                    })
                  : t('mapAllTables', { count: connectorDetails.tableNames.length })}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setTables((current) => [...current, newTable(connectorDetails.tableNames[0])]);
                  if (!credentials) requestCredentials();
                }}
              >
                <Plus aria-hidden="true" />
                {t('addTable')}
              </Button>
              {error && (
                <p
                  className="m-0 text-[13px] text-[color:var(--color-danger-700,#b91c1c)]"
                  role="alert"
                >
                  {error}
                </p>
              )}
              <div className="mt-4.5 flex items-center justify-end gap-3">
                <Button
                  type="submit"
                  disabled={createMutation.isPending || bulkMapping.isPending || !tables.length}
                >
                  {createMutation.isPending && (
                    <LoaderCircle className="animate-spin" aria-hidden="true" />
                  )}
                  {t('create')}
                </Button>
              </div>
            </form>
          )}
        </ColumnCredentialsProvider>
      )}
    </section>
  );
}
