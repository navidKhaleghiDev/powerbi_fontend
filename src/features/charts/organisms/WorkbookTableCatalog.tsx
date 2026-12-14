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
  getSemanticModelTables,
  listSemanticModels,
  semanticFieldName,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  columnRole,
  dimensionGranularities,
  granularityLabels,
  isDateColumn,
  isNumericColumn,
  type AxisShelf,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { beginDrag, fieldType, type CatalogField } from '@/features/dashboards/lib/workbook-drag';
import { getMartColumns, listMarts, type KpiTable } from '@/features/kpis/api/kpi-api';
import {
  KEY_SEMANTIC_MODEL_TABLES,
  KEY_WORKBOOK_MART_COLUMNS,
} from '@/features/kpis/api/query-keys';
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

function CatalogColumnIcon({ type, measure }: { type: string; measure: boolean }) {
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
}

function CatalogColumns({
  tableName,
  columns,
  onColumnPick,
}: Pick<KpiTable, 'columns'> & { tableName: string; onColumnPick?: ColumnPick }) {
  const t = useTranslations('localWorkbook');
  const [expandedDate, setExpandedDate] = useState<string | null>(null);
  return (
    <ul className="nb-workbook-catalog-columns">
      {columns.map((column) => {
        const field = { table: tableName, column: column.name };
        const label = column.display_name?.trim() || column.name;
        const measure = columnRole(column) === 'measure';
        const preferred = measure ? 'rows' : 'columns';
        const dateField = isDateColumn(column.type);
        const expanded = expandedDate === column.name;
        const content = (
          <>
            <CatalogColumnIcon type={column.type} measure={measure} />
            <bdi className="nb-workbook-catalog-name" dir="auto">
              {label}
            </bdi>
          </>
        );
        return (
          <li key={column.name} title={column.type ? `${label} · ${column.type}` : label}>
            {onColumnPick ? (
              <Button
                type="button"
                variant="ghost"
                size="auto"
                className="nb-workbook-catalog-field"
                aria-expanded={dateField ? expanded : undefined}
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
                onClick={(event) => {
                  if (dateField && !event.altKey && !event.shiftKey) {
                    setExpandedDate(expanded ? null : column.name);
                    return;
                  }
                  onColumnPick(
                    field,
                    event.altKey
                      ? 'filters'
                      : event.shiftKey
                        ? preferred === 'rows'
                          ? 'columns'
                          : 'rows'
                        : preferred,
                  );
                }}
              >
                {content}
                {dateField && (
                  <ChevronDown size={12} className="nb-workbook-date-chevron" aria-hidden />
                )}
              </Button>
            ) : (
              <>{content}</>
            )}
            {dateField && expanded && onColumnPick && (
              <ul
                className="nb-workbook-date-granularities"
                aria-label={`${label}: ${t('dateGrouping')}`}
              >
                {dimensionGranularities.map((granularity) => (
                  <li key={granularity}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="auto"
                      className="nb-workbook-date-granularity"
                      onClick={() => onColumnPick({ ...field, granularity }, 'columns')}
                    >
                      <Clock size={12} aria-hidden />
                      <span>{t(granularityLabels[granularity])}</span>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function WorkbookTableCatalog({
  onColumnPick,
  preferredSemanticModelId,
}: {
  onColumnPick?: ColumnPick;
  preferredSemanticModelId?: number;
}) {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const [activeTab, setActiveTab] = useState<'marts' | 'semantic'>('semantic');
  const { signedIn } = useWorkbookCatalog({ enabled: false });
  const queryClient = useQueryClient();
  const marts = useQuery({
    queryKey: ['workbook-marts'],
    queryFn: ({ signal }) => listMarts(signal),
    enabled: signedIn,
    retry: false,
  });
  const models = useQuery({
    queryKey: ['semantic-models'],
    queryFn: ({ signal }) => listSemanticModels(signal),
    enabled: signedIn,
    retry: false,
  });
  const [modelSelection, setOpenedModel] = useState<number | null | undefined>(undefined);
  const openedModel =
    modelSelection === undefined
      ? (preferredSemanticModelId ?? models.data?.[0]?.id ?? null)
      : modelSelection;
  const modelTables = useQuery({
    queryKey: [...KEY_SEMANTIC_MODEL_TABLES, openedModel],
    queryFn: ({ signal }) => getSemanticModelTables(openedModel ?? 0, signal),
    enabled: signedIn && openedModel !== null,
    retry: false,
  });
  const [openedMart, setOpenedMart] = useState('');
  const martColumns = useQuery({
    queryKey: [...KEY_WORKBOOK_MART_COLUMNS, openedMart],
    queryFn: ({ signal }) => getMartColumns(openedMart, signal),
    enabled: signedIn && !!openedMart,
    retry: false,
  });
  const [search, setSearch] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const searchLabel = t('catalogSearch');
  const term = search.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(term);
  const martSearchResults = useQueries({
    queries: (marts.data?.marts ?? []).map((name) => ({
      queryKey: [...KEY_WORKBOOK_MART_COLUMNS, name],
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
        (column) => !term || tableMatches || matches(column.display_name?.trim() || column.name),
      ) ?? [];
    return !term || tableMatches || columns.length
      ? [{ name, details, columns, openForSearch: Boolean(term && columns.length) }]
      : [];
  });
  const updateSearch = (value: string) => {
    setSearch(value);
  };

  return (
    <aside
      className={[
        'nb-workbook-sidebar',
        'nb-workbook-catalog',
        activeTab === 'semantic' && 'nb-workbook-catalog-semantic',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={t('tables')}
    >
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
              aria-selected={activeTab === 'semantic'}
              className="nb-workbook-catalog-tab"
              onClick={() => setActiveTab('semantic')}
            >
              <span
                className="nb-workbook-catalog-tab-label"
                title={locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
              >
                {locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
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
                            queryKey: [...KEY_WORKBOOK_MART_COLUMNS, next],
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
          ) : models.isPending ? (
            <p role="status">{t('catalogLoading')}</p>
          ) : models.isError ? (
            <p role="alert">
              {locale === 'fa'
                ? 'بارگذاری لایه‌های معنایی انجام نشد.'
                : 'Could not load semantic layers.'}{' '}
              <Button
                variant="ghost"
                size="auto"
                type="button"
                onClick={() => void models.refetch()}
              >
                {t('catalogRetry')}
              </Button>
            </p>
          ) : (
            <section
              className="nb-workbook-marts nb-workbook-semantic-models"
              aria-label={locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
            >
              {models.data
                ?.filter((model) => !term || matches(model.title) || model.id === openedModel)
                .map((model) => (
                  <div className="nb-workbook-mart-entry" key={model.id}>
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      className="nb-workbook-catalog-row nb-workbook-mart-tab"
                      aria-expanded={openedModel === model.id}
                      onClick={() => setOpenedModel(openedModel === model.id ? null : model.id)}
                    >
                      <ChevronDown size={13} className="nb-workbook-catalog-chevron" aria-hidden />
                      <Table2 size={14} aria-hidden />
                      <bdi>{model.title}</bdi>
                    </Button>
                    {openedModel === model.id && (
                      <div className="nb-workbook-mart-columns">
                        {modelTables.isPending ? (
                          <p role="status">{t('catalogLoading')}</p>
                        ) : modelTables.isError ? (
                          <p role="alert">
                            {modelTables.error.message}{' '}
                            <Button
                              variant="ghost"
                              size="auto"
                              type="button"
                              onClick={() => void modelTables.refetch()}
                            >
                              {t('catalogRetry')}
                            </Button>
                          </p>
                        ) : (
                          modelTables.data?.map((table, index) => {
                            const columns = table.columns
                              .filter(
                                (column) =>
                                  !term ||
                                  matches(model.title) ||
                                  matches(table.name) ||
                                  matches(column.display_name?.trim() || column.name),
                              )
                              .map((column) => ({
                                ...column,
                                name: semanticFieldName(column.name, index),
                              }));
                            return (
                              <div className="nb-workbook-semantic-table" key={table.name}>
                                {!term && (
                                  <strong className="nb-workbook-semantic-table-heading">
                                    <Table2 size={13} aria-hidden />
                                    <bdi>{table.name}</bdi>
                                    <span>{columns.length}</span>
                                  </strong>
                                )}
                                <CatalogColumns
                                  tableName={`semantic:${model.id}`}
                                  columns={columns}
                                  onColumnPick={onColumnPick}
                                />
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                ))}
              {!models.data?.length && <p role="status">{t('catalogEmpty')}</p>}
            </section>
          )}
        </>
      )}
    </aside>
  );
}
