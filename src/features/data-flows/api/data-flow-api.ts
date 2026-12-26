import { useQuery } from '@tanstack/react-query';

import {
  API_CONNECT,
  API_CONNECT_NAME,
  API_CONNECT_NAME_CONFIG,
  API_CONSUMER,
  API_DATABASES_TABLES,
  API_DATABASE_COLUMNS,
  API_DATABASE_CONNECTION_TEST,
  API_DATABASE_TYPES,
  API_DATA_TYPES,
} from '@/shared/network/endpoints';
import { http } from '@/shared/network/http/http';

export type DatabaseCategory = 'sql' | 'analytic' | 'nosql';

export interface DatabaseType {
  id: number;
  db_type: string;
  category: string;
  image: string;
}

export interface PaginatedDatabaseTypes {
  count: number;
  next: string | null;
  previous: string | null;
  results: DatabaseType[];
}

export interface DatabaseDataType {
  name: string;
  value: string;
}

export const getDataTypes = async (dbType: string): Promise<DatabaseDataType[]> => {
  const payload = await http.get<unknown>(
    `${API_DATA_TYPES}?${new URLSearchParams({ db_type: dbType }).toString()}`,
  );
  if (!Array.isArray(payload)) throw new Error('The data types response has an unexpected format');
  return (payload as unknown[]).filter(
    (item): item is DatabaseDataType =>
      typeof item === 'object' &&
      item !== null &&
      'name' in item &&
      'value' in item &&
      typeof item.name === 'string' &&
      typeof item.value === 'string',
  );
};

export interface DatabaseCredentials {
  db_type: string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface DatabaseTable {
  schema_name: string;
  table_name: string;
  columns: DatabaseTableColumn[];
}

export interface DatabaseTableColumn {
  database_name: string;
  schema_name: string;
  table_name: string;
  column_name: string;
  data_type: string;
  max_length: number | null;
  numeric_precision: number | null;
  numeric_scale: number | null;
}

export interface SuggestedColumn {
  column_name: string;
  data_type: string;
  consumer_type: string | null;
  is_primary?: boolean;
  constraint_key?: string;
  related_table?: string;
  related_column?: string;
  relation_type?: 'foreign_key';
}

export interface DatabaseColumnsResponse {
  columns: SuggestedColumn[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const getMessage = (value: unknown): string | undefined => {
  if (!isRecord(value)) return undefined;
  for (const key of ['message', 'detail', 'error']) {
    if (typeof value[key] === 'string' && value[key].trim()) return value[key];
  }
  return undefined;
};

const unwrapData = (value: unknown): unknown =>
  isRecord(value) && 'data' in value ? value.data : value;

const normalizeTableName = (value: unknown): DatabaseTable | null => {
  if (typeof value === 'string') {
    const qualifiedName = value.trim();
    if (!qualifiedName) return null;
    const separator = qualifiedName.lastIndexOf('.');
    return {
      schema_name: separator > 0 ? qualifiedName.slice(0, separator) : 'public',
      table_name: separator > 0 ? qualifiedName.slice(separator + 1) : qualifiedName,
      columns: [],
    };
  }
  if (!isRecord(value)) return null;
  const tableName = value.table_name ?? value.name ?? value.table;
  if (typeof tableName !== 'string' || !tableName.trim()) return null;
  const schemaName = value.schema_name ?? value.schema;
  return {
    schema_name: typeof schemaName === 'string' && schemaName.trim() ? schemaName : 'public',
    table_name: tableName,
    columns: Array.isArray(value.columns)
      ? value.columns.filter(isRecord).map((column) => ({
          database_name: typeof column.database_name === 'string' ? column.database_name : '',
          schema_name: typeof column.schema_name === 'string' ? column.schema_name : '',
          table_name: typeof column.table_name === 'string' ? column.table_name : tableName,
          column_name: typeof column.column_name === 'string' ? column.column_name : '',
          data_type: typeof column.data_type === 'string' ? column.data_type : '',
          max_length: typeof column.max_length === 'number' ? column.max_length : null,
          numeric_precision:
            typeof column.numeric_precision === 'number' ? column.numeric_precision : null,
          numeric_scale: typeof column.numeric_scale === 'number' ? column.numeric_scale : null,
        }))
      : [],
  };
};

const normalizeSuggestedColumn = (value: unknown): SuggestedColumn | null => {
  if (typeof value === 'string') {
    return { column_name: value, data_type: '', consumer_type: null };
  }
  if (!isRecord(value)) return null;
  const name = value.column_name ?? value.name ?? value.column;
  if (typeof name !== 'string' || !name.trim()) return null;
  const dataType = value.data_type ?? value.postgres_type ?? value.type;
  const consumerType = value.consumer_type ?? value.suggested_consumer_type;
  const constraintKey = typeof value.constraint_key === 'string' ? value.constraint_key.trim() : '';
  const relatedTable = typeof value.related_table === 'string' ? value.related_table.trim() : '';
  const relatedColumn = typeof value.related_column === 'string' ? value.related_column.trim() : '';
  return {
    column_name: name,
    data_type: typeof dataType === 'string' ? dataType : '',
    consumer_type: typeof consumerType === 'string' ? consumerType : null,
    ...(typeof value.is_primary === 'boolean' ? { is_primary: value.is_primary } : {}),
    ...(constraintKey ? { constraint_key: constraintKey } : {}),
    ...(relatedTable ? { related_table: relatedTable } : {}),
    ...(relatedColumn ? { related_column: relatedColumn } : {}),
    ...(value.relation_type === 'foreign_key' ? { relation_type: 'foreign_key' as const } : {}),
  };
};

const findArray = (value: unknown, keys: string[]): unknown[] | null => {
  if (Array.isArray(value)) return value as unknown[];
  if (!isRecord(value)) return null;
  for (const key of keys) {
    if (Array.isArray(value[key])) return value[key] as unknown[];
  }
  for (const key of ['data', 'result', 'payload']) {
    if (key in value) {
      const nested = findArray(value[key], keys);
      if (nested) return nested;
    }
  }
  return null;
};

export const getDatabaseTypes = async (options: {
  page: number;
  category: string;
  search: string;
  ordering: string;
}): Promise<PaginatedDatabaseTypes> => {
  const params = new URLSearchParams({ page: String(options.page), ordering: options.ordering });
  if (options.category) params.set('category', options.category);
  if (options.search.trim()) params.set('search', options.search.trim());
  const payload = unwrapData(await http.get<unknown>(`${API_DATABASE_TYPES}?${params.toString()}`));
  const results = findArray(payload, ['results', 'items']);
  if (!results) throw new Error('The database types response has an unexpected format');
  const normalizedResults = results.flatMap((value, index) => {
    if (!isRecord(value) || typeof value.db_type !== 'string') return [];
    return [
      {
        id: typeof value.id === 'number' ? value.id : index,
        db_type: value.db_type,
        category: typeof value.category === 'string' ? value.category : 'unknown',
        image: typeof value.image === 'string' ? value.image : '',
      },
    ];
  });
  const record = isRecord(payload) ? payload : {};
  return {
    count: typeof record.count === 'number' ? record.count : normalizedResults.length,
    next: typeof record.next === 'string' ? record.next : null,
    previous: typeof record.previous === 'string' ? record.previous : null,
    results: normalizedResults,
  };
};

export const testDatabaseConnection = async (credentials: DatabaseCredentials): Promise<void> => {
  const responseData = await http.post<unknown>(API_DATABASE_CONNECTION_TEST, credentials);
  const result = unwrapData(responseData);
  if (isRecord(result) && result.success === false)
    throw new Error(getMessage(result) ?? 'The database connection test failed');
};

export const getDatabaseTables = async (credentials: DatabaseCredentials) => {
  const responseData = await http.post<unknown>(API_DATABASES_TABLES, credentials);
  const payload = unwrapData(responseData);
  if (isRecord(payload) && payload.success === false) {
    throw new Error(getMessage(payload) ?? 'Unable to load database tables');
  }
  const rawTables = findArray(payload, ['tables', 'results', 'items']);
  if (!rawTables) throw new Error('The database tables response has an unexpected format');
  return rawTables.flatMap((table) => {
    const normalized = normalizeTableName(table);
    return normalized ? [normalized] : [];
  });
};

export const getDatabaseColumns = async (
  credentials: DatabaseCredentials,
  table: string,
): Promise<DatabaseColumnsResponse> => {
  const responseData = await http.post<unknown>(API_DATABASE_COLUMNS, { ...credentials, table });
  const payload = unwrapData(responseData);
  if (isRecord(payload) && payload.success === false) {
    throw new Error(getMessage(payload) ?? 'Unable to load database columns');
  }
  const rawColumns = findArray(payload, ['columns', 'results', 'items']);
  if (rawColumns) {
    return {
      columns: rawColumns.flatMap((column) => {
        const normalized = normalizeSuggestedColumn(column);
        return normalized ? [normalized] : [];
      }),
    };
  }
  throw new Error('The database columns response has an unexpected format');
};

export interface ConnectorConfig {
  name: string;
  db_type: string;
  config: Record<string, string | number | boolean>;
}

export interface ConsumerColumnMapping {
  source: string;
  target: string;
  type: string;
  constraint_key?: string;
  related_table?: string;
  related_column?: string;
  relation_type?: 'foreign_key';
}

export interface ConsumerTableConfig {
  source_table: string;
  target_table: string;
  columns: ConsumerColumnMapping[];
  order_by: string[];
}

export interface ConsumerConfig {
  db_type: 'clickhouse';
  'topic.prefix': string;
  tables: ConsumerTableConfig[];
}

export const getCdcConnections = async (): Promise<string[][]> => {
  const payload = unwrapData(await http.get<unknown>(API_CONNECT));
  if (isRecord(payload) && payload.success === false) {
    throw new Error(getMessage(payload) ?? 'Unable to load CDC connections');
  }
  if (!Array.isArray(payload)) {
    throw new Error('The CDC connections response has an unexpected format');
  }
  // Flat responses list each connector as its own string. Nested responses
  // contain rows of values for each connector.
  if (payload.every((value): value is string => typeof value === 'string')) {
    return payload.map((value) => [value]);
  }
  return payload.flatMap((entry) => {
    if (!Array.isArray(entry)) return [];
    return [entry.filter((value): value is string => typeof value === 'string')];
  });
};

export const getConnectorConfig = async (source: string): Promise<unknown> => {
  const payload = unwrapData(await http.get<unknown>(API_CONNECT_NAME_CONFIG(source)));
  if (isRecord(payload) && payload.success === false) {
    throw new Error(getMessage(payload) ?? 'Unable to load connector configuration');
  }
  return payload;
};

export async function getConnectorDetails(name: string): Promise<unknown> {
  const payload = unwrapData(await http.get<unknown>(API_CONNECT_NAME(name)));
  if (isRecord(payload) && payload.success === false) {
    throw new Error(getMessage(payload) ?? 'Unable to load connector details');
  }
  return payload;
}

export function useGetConnectorDetails(name: string) {
  return useQuery({
    queryKey: ['cdc-connector-details', name],
    queryFn: () => getConnectorDetails(name),
  });
}

export function useGetConnectorConfig(name: string) {
  return useQuery({
    queryKey: ['cdc-connector-config', name],
    queryFn: () => getConnectorConfig(name),
  });
}

export const deleteConnector = async (name: string): Promise<void> => {
  const result = unwrapData(await http.delete<unknown>(API_CONNECT_NAME(name)));
  if (isRecord(result) && result.success === false) {
    throw new Error(getMessage(result) ?? 'The connector could not be deleted');
  }
};

export const createConnector = async (connector: ConnectorConfig): Promise<void> => {
  const responseData = await http.post<unknown>(API_CONNECT, connector);
  const result = unwrapData(responseData);
  if (isRecord(result) && result.success === false) {
    throw new Error(getMessage(result) ?? 'The connector could not be created');
  }
};

export const createConsumer = async (consumer: ConsumerConfig): Promise<void> => {
  const responseData = await http.post<unknown>(API_CONSUMER, consumer);
  const result = unwrapData(responseData);
  if (isRecord(result) && result.success === false) {
    throw new Error(getMessage(result) ?? 'The ClickHouse consumer could not be created');
  }
};
