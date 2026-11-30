import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import {
  Braces,
  CalendarDays,
  ChevronDown,
  Clock,
  Columns3,
  Hash,
  List,
  Search,
  Table2,
  X,
} from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  columnRole,
  isNumericColumn,
  type AxisShelf,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { beginDrag, fieldType, type CatalogField } from '@/features/dashboards/lib/workbook-drag';
import { getMartColumns, listMarts, type KpiTable } from '@/features/kpis/api/kpi-api';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

type ColumnPick = (field: CatalogField, shelf: AxisShelf | 'filters') => void;

const columnTypeIcons = {
  date: CalendarDays,
  dateTime: Clock,
  number: Hash,
  list: List,
  structured: Braces,
  other: Columns3,
};

const columnType = (type: string) => {
  const baseType = (type ?? '').trim().replace(/^(?:(?:Nullable|LowCardinality)\s*\(\s*)+/i, '');
  const name = baseType.match(/^[a-z][a-z\d]*/i)?.[0].toLowerCase() ?? '';
  if (isNumericColumn(baseType)) return 'number';
  if (/^(?:string|fixedstring|enum(?:8|16)?|uuid|ipv[46])$/.test(name)) return 'text';
  if (/^bool(?:ean)?$/.test(name)) return 'boolean';
  if (/^date(?:32)?$/.test(name)) return 'date';
  if (/^(?:datetime(?:64)?|time(?:64)?)$/.test(name)) return 'dateTime';
  if (/^(?:array|nested)$/.test(name)) return 'list';
  if (/^(?:json|object|map|tuple|variant|dynamic)$/.test(name)) return 'structured';
  return 'other';
};

const CatalogColumnIcon = ({ type, measure }: { type: string; measure: boolean }) => {
  const kind = columnType(type);
  const glyph = kind === 'text' ? 'Abc' : kind === 'boolean' ? 'T/F' : null;
  const Icon = kind === 'text' || kind === 'boolean' ? null : columnTypeIcons[kind];

  return (
    <span
      className="nb-workbook-column-type"
      data-column-type={kind}
      data-measure={measure || undefined}
      aria-hidden="true"
      dir="ltr"
    >
      {Icon ? <Icon className="size-3.5" /> : glyph}
    </span>
  );
};

const CatalogColumns = ({
  tableName,
  columns,
  onColumnPick,
}: Pick<KpiTable, 'columns'> & { tableName: string; onColumnPick?: ColumnPick }) => (
  <ul className="nb-workbook-catalog-columns">
    {columns.map((column) => {
      const field = { table: tableName, column: column.name };
      const measure = columnRole(column) === 'measure';
      const preferred = measure ? 'rows' : 'columns';
      const content = (
        <>
          <CatalogColumnIcon type={column.type} measure={measure} />
          <bdi className="nb-workbook-catalog-name" dir="auto">
            {column.name}
          </bdi>
        </>
      );
      return (
        <li key={column.name} title={column.type ? `${column.name} · ${column.type}` : column.name}>
          {onColumnPick ? (
            <Button
              type="button"
              variant="ghost"
              size="auto"
              className="nb-workbook-catalog-field"
              aria-description={column.type || undefined}
              aria-keyshortcuts="Alt+Enter"
              draggable
              onKeyDown={(event) => {
                if (event.altKey && event.key === 'Enter') {
                  event.preventDefault();
                  onColumnPick(field, 'filters');
                }
              }}
              onDragStart={(event) => beginDrag(event, fieldType, JSON.stringify(field))}
              onClick={(event) =>
                onColumnPick(
                  field,
                  event.altKey
                    ? 'filters'
                    : event.shiftKey
                      ? preferred === 'rows'
                        ? 'columns'
                        : 'rows'
                      : preferred,
                )
              }
            >
              {content}
            </Button>
          ) : (
            <>{content}</>
          )}
        </li>
      );
    })}
  </ul>
);

const CatalogTable = ({
  table,
  open,
  onToggle,
  onColumnPick,
}: {
  table: KpiTable;
  open: boolean;
  onToggle: () => void;
  onColumnPick?: ColumnPick;
}) => {
  const columnListId = useId();
  return (
    <li className="nb-workbook-catalog-table">
      <Button
        variant="ghost"
        size="auto"
        id={`${columnListId}-table`}
        type="button"
        className="nb-workbook-catalog-row"
        aria-expanded={open}
        aria-controls={columnListId}
        title={table.name}
        onClick={onToggle}
      >
        <ChevronDown size={13} className="nb-workbook-catalog-chevron" aria-hidden />
        <Table2 size={14} aria-hidden />
        <bdi className="nb-workbook-catalog-name" dir="auto">
          {table.name}
        </bdi>
      </Button>
      <div
        id={columnListId}
        hidden={!open}
        className={table.columns.length ? 'nb-workbook-catalog-expanded' : undefined}
        role={table.columns.length ? 'region' : undefined}
        aria-labelledby={table.columns.length ? `${columnListId}-table` : undefined}
      >
        {table.columns.length ? (
          <CatalogColumns
            tableName={table.name}
            columns={table.columns}
            onColumnPick={onColumnPick}
          />
        ) : null}
      </div>
    </li>
  );
};

export const WorkbookTableCatalog = ({ onColumnPick }: { onColumnPick?: ColumnPick }) => {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState<'marts' | 'tables'>('marts');
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: activeTab === 'tables' });
  const queryClient = useQueryClient();
  const marts = useQuery({
    queryKey: ['workbook-marts'],
    queryFn: ({ signal }) => listMarts(signal),
    enabled: signedIn,
    retry: false,
  });
  const [openedMart, setOpenedMart] = useState('');
  const martColumns = useQuery({
    queryKey: ['workbook-mart-columns', openedMart],
    queryFn: ({ signal }) => getMartColumns(openedMart, signal),
    enabled: signedIn && !!openedMart,
    retry: false,
  });
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<ReadonlyMap<string, boolean>>(new Map());
  const searchInput = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const searchLabel = t(activeTab === 'tables' ? 'catalogSearchTables' : 'catalogSearch');
  const term = search.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(term);
  const martSearchResults = useQueries({
    queries: (marts.data?.marts ?? []).map((name) => ({
      queryKey: ['workbook-mart-columns', name],
      queryFn: ({ signal }: { signal: AbortSignal }) => getMartColumns(name, signal),
      enabled: signedIn && activeTab === 'marts' && Boolean(term),
      retry: false,
    })),
  });
  const visibleMarts = (marts.data?.marts ?? []).flatMap((name, index) => {
    const details =
      martSearchResults[index]?.data ?? (name === openedMart ? martColumns.data : undefined);
    const tableMatches = matches(name);
    const columns =
      details?.columns.filter(
        ({ name: columnName }) => !term || tableMatches || matches(columnName),
      ) ?? [];
    return !term || tableMatches || columns.length
      ? [{ name, details, columns, openForSearch: Boolean(term && columns.length) }]
      : [];
  });
  const visibleTables = (catalog.data ?? [])
    .map((table) => {
      const tableMatches = !term || matches(table.name);
      const columns = tableMatches
        ? table.columns
        : table.columns.filter(({ name }) => matches(name));
      return { ...table, columns, openForSearch: Boolean(term && !tableMatches && columns.length) };
    })
    .filter((table) => !term || matches(table.name) || table.columns.length > 0);
  const updateSearch = (value: string) => {
    setSearch(value);
  };

  return (
    <aside className="nb-workbook-sidebar nb-workbook-catalog" aria-label={t('tables')}>
      {!signedIn ? (
        <Link className="nb-workbook-catalog-link" to="/$locale/login" params={{ locale }}>
          {t('catalogSignIn')}
        </Link>
      ) : (
        <>
          <div className="nb-workbook-catalog-tabs" role="tablist" aria-label={t('tables')}>
            <Button
              type="button"
              variant="ghost"
              size="auto"
              role="tab"
              aria-selected={activeTab === 'marts'}
              className="nb-workbook-catalog-tab"
              onClick={() => setActiveTab('marts')}
            >
              {locale === 'fa' ? 'مارت‌ها' : 'Marts'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="auto"
              role="tab"
              aria-selected={activeTab === 'tables'}
              className="nb-workbook-catalog-tab"
              onClick={() => setActiveTab('tables')}
            >
              <span
                className="nb-workbook-catalog-tab-label"
                title={locale === 'fa' ? 'جدول‌های پیش‌فرض' : 'Default tables'}
              >
                {locale === 'fa' ? 'جدول‌های پیش‌فرض' : 'Default tables'}
              </span>
            </Button>
          </div>
          <div className="nb-workbook-catalog-search-field" role="search">
            <label htmlFor={searchId}>{searchLabel}</label>
            <div className="nb-workbook-catalog-search">
              <Search size={15} aria-hidden />
              <Input
                id={searchId}
                ref={searchInput}
                type="search"
                dir="auto"
                value={search}
                onChange={(event) => updateSearch(event.target.value)}
              />
              {search && (
                <Button
                  variant="ghost"
                  size="auto"
                  type="button"
                  aria-label={t('catalogClearSearch')}
                  title={t('catalogClearSearch')}
                  onClick={() => {
                    updateSearch('');
                    searchInput.current?.focus();
                  }}
                >
                  <X size={13} aria-hidden />
                </Button>
              )}
            </div>
          </div>
          {activeTab === 'marts' ? (
            marts.isPending && !marts.data ? (
              <p aria-live="polite">
                {locale === 'fa' ? 'در حال بارگذاری مارت‌ها…' : 'Loading marts…'}
              </p>
            ) : marts.isError && !marts.data ? (
              <div>
                <p>{locale === 'fa' ? 'بارگذاری مارت‌ها انجام نشد.' : 'Could not load marts.'}</p>
                <Button
                  variant="ghost"
                  size="auto"
                  type="button"
                  onClick={() => void marts.refetch()}
                >
                  {t('catalogRetry')}
                </Button>
              </div>
            ) : !marts.data?.marts.length ? (
              <p>{t('catalogEmpty')}</p>
            ) : visibleMarts.length === 0 &&
              martSearchResults.some((result) => result.isPending) ? (
              <p role="status">{t('catalogLoading')}</p>
            ) : visibleMarts.length === 0 ? (
              <p role="status">{t('catalogNoTablesMatch')}</p>
            ) : (
              <section
                className="nb-workbook-marts"
                aria-label={locale === 'fa' ? 'مارت‌ها' : 'Marts'}
              >
                {visibleMarts.map(({ name, details, columns, openForSearch }) => (
                  <div className="nb-workbook-mart-entry" key={name}>
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      className="nb-workbook-catalog-row nb-workbook-mart-tab"
                      aria-expanded={openedMart === name || openForSearch}
                      onClick={() => {
                        const next = openedMart === name ? '' : name;
                        setOpenedMart(next);
                        if (next) {
                          void queryClient.fetchQuery({
                            queryKey: ['workbook-mart-columns', next],
                            queryFn: ({ signal }) => getMartColumns(next, signal),
                          });
                        }
                      }}
                    >
                      <ChevronDown size={13} className="nb-workbook-catalog-chevron" aria-hidden />
                      <Table2 size={14} aria-hidden />
                      <bdi>{name}</bdi>
                    </Button>
                    {(openedMart === name || openForSearch) && (
                      <div className="nb-workbook-mart-columns">
                        {!details && martColumns.isPending ? (
                          <p aria-live="polite">
                            {locale === 'fa' ? 'در حال بارگذاری ستون‌ها…' : 'Loading columns…'}
                          </p>
                        ) : !details && martColumns.isError ? (
                          <div role="alert">
                            <p>
                              {martColumns.error instanceof Error
                                ? martColumns.error.message
                                : 'Unable to load mart columns'}
                            </p>
                            <Button
                              variant="ghost"
                              size="auto"
                              type="button"
                              onClick={() => void martColumns.refetch()}
                            >
                              {t('catalogRetry')}
                            </Button>
                          </div>
                        ) : details ? (
                          columns.length ? (
                            <CatalogColumns
                              tableName={details.name}
                              columns={columns}
                              onColumnPick={onColumnPick}
                            />
                          ) : (
                            <p role="status">{t('catalogNoResults')}</p>
                          )
                        ) : null}
                      </div>
                    )}
                  </div>
                ))}
              </section>
            )
          ) : catalog.isPending && !catalog.data ? (
            <p aria-live="polite">
              {locale === 'fa' ? 'در حال بارگذاری جدول‌ها…' : 'Loading tables…'}
            </p>
          ) : catalog.isError && !catalog.data ? (
            <div>
              <p>{locale === 'fa' ? 'بارگذاری جدول‌ها انجام نشد.' : 'Could not load tables.'}</p>
              <Button
                variant="ghost"
                size="auto"
                type="button"
                onClick={() => void catalog.refetch()}
              >
                {t('catalogRetry')}
              </Button>
            </div>
          ) : visibleTables.length ? (
            <ul className="nb-workbook-catalog-list">
              {visibleTables.map((table) => (
                <CatalogTable
                  key={table.name}
                  table={table}
                  open={expanded.get(table.name) === true || table.openForSearch}
                  onColumnPick={onColumnPick}
                  onToggle={() =>
                    setExpanded((current) =>
                      new Map(current).set(table.name, !current.get(table.name)),
                    )
                  }
                />
              ))}
            </ul>
          ) : (
            <p role="status">{term ? t('catalogNoResults') : t('catalogEmpty')}</p>
          )}
        </>
      )}
    </aside>
  );
};
