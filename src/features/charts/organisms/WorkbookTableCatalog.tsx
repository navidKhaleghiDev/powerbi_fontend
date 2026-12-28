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
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';

const martTabClassName = `group/mart grid! w-full grid-cols-[auto_auto_minmax(0,1fr)] items-center gap-[0.33rem] min-h-[1.68rem] px-[0.3rem]! py-[0.13rem]! border-0! text-[0.82rem]! font-normal! text-start aria-expanded:text-(--nb-accent) aria-expanded:bg-[#e9f0fb] [&>bdi]:block [&>bdi]:min-w-0 [&>bdi]:truncate [&>bdi]:[direction:ltr] [.nb-workbook-semantic-models_&]:min-h-10 [.nb-workbook-semantic-models_&]:gap-2 [.nb-workbook-semantic-models_&]:p-2! [.nb-workbook-semantic-models_&]:text-[#253b5c]! [.nb-workbook-semantic-models_&]:font-[650]! [.nb-workbook-semantic-models_&]:aria-expanded:bg-[#eaf2ff]! [.nb-workbook-semantic-models_&]:aria-expanded:text-[#2857a1]! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:min-h-[38px] [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:rounded-[6px] [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:bg-transparent! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:shadow-none! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:font-medium! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:text-[#344967]! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:hover:bg-[#f1f5fb]! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:aria-expanded:bg-[#f0f5fd]! [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:aria-expanded:text-[#3158be]!`;

const catalogTabClassName = `w-full min-w-0 min-h-[1.8rem] justify-center! px-[0.3rem]! py-[0.2rem]! rounded-[0.25rem] text-[#51627a]! text-[0.78rem]! font-normal! whitespace-nowrap aria-selected:bg-white! aria-selected:text-[#244cc2]! aria-selected:shadow-[0_1px_3px_#1c2e481c] [.nb-workbook-catalog-semantic_&]:min-h-[34px] [.nb-workbook-catalog-semantic_&]:rounded-[7px] [.nb-workbook-catalog-semantic_&]:text-xs! [.nb-workbook-catalog-semantic_&]:font-semibold!`;

const martEntryClassName = `flex-none min-w-0 [.nb-workbook-semantic-models_&]:overflow-hidden [.nb-workbook-semantic-models_&]:rounded-[10px] [.nb-workbook-semantic-models_&]:border [.nb-workbook-semantic-models_&]:border-[#e0e8f2] [.nb-workbook-semantic-models_&]:bg-white [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:border-0 [.nb-workbook-sheet_.nb-workbook-semantic-models_&]:bg-transparent`;

const martColumnsClassName = `max-h-none overflow-visible ps-[0.1rem] [scrollbar-width:thin] [scrollbar-color:#7487a3_#eef3f9] hover:[scrollbar-color:#516987_#eef3f9] focus-within:[scrollbar-color:#516987_#eef3f9] [.nb-workbook-semantic-models_&]:px-2 [.nb-workbook-semantic-models_&]:pt-1 [.nb-workbook-semantic-models_&]:pb-2.5`;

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
      className="pointer-events-none inline-grid w-[1.35rem] place-items-center text-[0.66rem] leading-none font-semibold text-[#1e6286] select-none data-measure:text-[#087266] data-[column-type=other]:text-(--nb-muted) [.nb-workbook-semantic-models_&]:size-[22px]"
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
    <ul className="m-0 list-none ps-1 [&>li]:grid [&>li]:min-h-[1.45rem] [&>li]:grid-cols-[auto_minmax(0,1fr)] [&>li]:items-center [&>li]:gap-[0.3rem] [&>li]:px-[0.22rem] [&>li]:py-[0.12rem] [&>li]:text-[0.78rem] [&>li]:text-(--nb-muted) [.nb-workbook-semantic-models_&]:p-0 [.nb-workbook-semantic-models_&]:[&>li]:p-0">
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
            <bdi className="pointer-events-none block min-w-0 truncate select-none" dir="auto">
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
                className="group/field col-span-full flex! min-h-[1.45rem] w-full items-center justify-start! gap-1 px-[0.15rem]! py-0! text-left text-[length:inherit]! font-normal! [direction:ltr] active:cursor-grabbing [&>bdi]:order-1 [&>bdi]:flex-1 [&>span]:order-2 [&[aria-expanded]]:cursor-pointer [.nb-workbook-semantic-models_&]:min-h-[31px] [.nb-workbook-semantic-models_&]:cursor-grab [.nb-workbook-semantic-models_&]:gap-1.5 [.nb-workbook-semantic-models_&]:rounded-[6px] [.nb-workbook-semantic-models_&]:px-1.5! [.nb-workbook-semantic-models_&]:py-1! [.nb-workbook-semantic-models_&]:text-xs! [.nb-workbook-semantic-models_&]:text-[#526581]! [.nb-workbook-semantic-models_&]:hover:bg-[#edf4ff]! [.nb-workbook-semantic-models_&]:hover:text-[#214f9d]! [.nb-workbook-semantic-models_&]:focus-visible:bg-[#edf4ff]! [.nb-workbook-semantic-models_&]:focus-visible:text-[#214f9d]!"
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
                  <ChevronDown
                    size={12}
                    className="order-3 block size-3 flex-[0_0_12px] text-current transition-transform duration-150 ease-[ease] group-aria-expanded/field:rotate-180"
                    aria-hidden
                  />
                )}
              </Button>
            ) : (
              <>{content}</>
            )}
            {dateField && expanded && onColumnPick && (
              <ul
                className="col-span-full m-0 grid list-none ps-[1.65rem] pb-[0.15rem] [&>li]:block [&>li]:min-h-0 [&>li]:p-0"
                aria-label={`${label}: ${t('dateGrouping')}`}
              >
                {dimensionGranularities.map((granularity) => (
                  <li key={granularity}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="auto"
                      className="flex min-h-[1.65rem] w-full items-center justify-start! gap-[0.45rem] rounded-[6px] px-[0.35rem]! py-[0.2rem]! text-start text-xs! text-[#526581]! hover:bg-[#edf4ff]! hover:text-[#214f9d]! focus-visible:bg-[#edf4ff]! focus-visible:text-[#214f9d]!"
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
        'flex h-full min-h-0 min-w-0 flex-col content-start overflow-hidden border-e border-(--nb-border) max-[681px]:border-e-0 max-[681px]:border-b [&_button]:text-start [&_button]:[overflow-wrap:anywhere] [&_p]:text-[0.8rem] [&_p]:text-(--nb-muted) max-[681px]:[.nb-workbook-detail-view_&]:h-56',
        'nb-workbook-catalog [.nb-workbook-sheet_&]:rounded-lg [.nb-workbook-sheet_&]:border [.nb-workbook-sheet_&]:border-[#d5e0efd9] [.nb-workbook-sheet_&]:bg-white! [.nb-workbook-sheet_&]:shadow-[0_4px_18px_rgba(40,67,110,0.04)] [.nb-workbook-sheet_&]:backdrop-blur-[14px] [.nb-workbook-sheet>&]:self-stretch',
        activeTab === 'semantic'
          ? 'nb-workbook-catalog-semantic gap-2.5 bg-[#f7f9fc] p-3'
          : 'gap-[0.28rem] bg-[#f9fbfe] p-[0.42rem]',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={t('tables')}
    >
      {!signedIn ? (
        <Link
          className="p-[0.4rem] text-(--nb-accent) underline"
          to="/$locale/login"
          params={{ locale }}
        >
          {t('catalogSignIn')}
        </Link>
      ) : (
        <>
          <div
            className="grid grid-cols-2 gap-[0.2rem] rounded-[0.35rem] border border-[#d7e0ec] bg-[#edf2f8] p-[0.15rem] [.nb-workbook-catalog-semantic_&]:gap-[3px] [.nb-workbook-catalog-semantic_&]:rounded-[9px] [.nb-workbook-catalog-semantic_&]:border-0 [.nb-workbook-catalog-semantic_&]:bg-[#eaf0f7] [.nb-workbook-catalog-semantic_&]:p-[3px]"
            role="tablist"
            aria-label={t('tables')}
          >
            <Button
              type="button"
              variant="ghost"
              size="auto"
              role="tab"
              aria-selected={activeTab === 'marts'}
              className={catalogTabClassName}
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
              className={catalogTabClassName}
              onClick={() => setActiveTab('semantic')}
            >
              <span
                className="block min-w-0 truncate"
                title={locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
              >
                {locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
              </span>
            </Button>
          </div>
          <div
            className="grid min-w-0 gap-[0.2rem] pb-[0.28rem] [&>label]:px-[0.31rem] [&>label]:text-[0.8rem] [&>label]:text-(--nb-muted) [.nb-workbook-catalog-semantic_&]:gap-1.5 [.nb-workbook-catalog-semantic_&]:p-0 [.nb-workbook-catalog-semantic_&]:[&>label]:text-[11px] [.nb-workbook-catalog-semantic_&]:[&>label]:text-[#64748b]"
            role="search"
          >
            <label htmlFor={searchId}>{searchLabel}</label>
            <div className="flex h-10! max-h-10! min-h-10! min-w-0 items-center gap-[0.3rem] rounded-[0.24rem] border border-[#aab7ca] bg-white ps-[0.42rem] pe-[0.15rem] text-(--nb-muted) focus-within:border-(--nb-accent) focus-within:shadow-[0_0_0_1px_var(--nb-accent)] [&_button]:min-h-[1.45rem] [&_button]:w-auto! [&_button]:p-[0.12rem]! [&_input]:min-h-[1.8rem] [&_input]:w-0! [&_input]:flex-1 [&_input]:rounded-none! [&_input]:border-0! [&_input]:bg-transparent! [&_input]:px-0! [&_input]:py-[0.18rem]! [&_input]:text-[0.82rem]! [&_input::-webkit-search-cancel-button]:hidden [&_input:focus-visible]:[outline:none] [.nb-workbook-catalog-semantic_&]:min-h-9 [.nb-workbook-catalog-semantic_&]:rounded-lg [.nb-workbook-catalog-semantic_&]:border-[#d7e1ee] [.nb-workbook-catalog-semantic_&]:px-2.5 [.nb-workbook-catalog-semantic_&]:text-[#7185a2]">
              <Search size={15} aria-hidden />
              <SearchInput
                className="h-full! max-h-full! min-h-0!"
                id={searchId}
                ref={searchInput}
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
                className="flex min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:#a8b8cf_transparent] [scrollbar-gutter:stable] flex-col gap-[0.15rem] overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:w-[7px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-[#f9fbfe] [&::-webkit-scrollbar-thumb]:bg-[#a8b8cf] [&::-webkit-scrollbar-thumb:hover]:bg-[#718aa9] [&::-webkit-scrollbar-track]:bg-transparent"
                aria-label={locale === 'fa' ? 'مارت‌ها' : 'Marts'}
              >
                {visibleMarts.map(({ name, details, columns, openForSearch }) => (
                  <div className={martEntryClassName} key={name}>
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      className={martTabClassName}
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
                      <ChevronDown
                        size={13}
                        className="-rotate-90 group-aria-expanded/mart:rotate-0 rtl:rotate-90 rtl:group-aria-expanded/mart:rotate-0"
                        aria-hidden
                      />
                      <Table2 size={14} aria-hidden />
                      <bdi>{name}</bdi>
                    </Button>
                    {(openedMart === name || openForSearch) && (
                      <div className={martColumnsClassName}>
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
              className="nb-workbook-semantic-models flex min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:#a8b8cf_transparent] [scrollbar-gutter:auto]! [scrollbar-gutter:stable] flex-col gap-2! gap-[0.15rem] overflow-x-hidden overflow-y-auto [&::-webkit-scrollbar]:w-[7px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:border-2 [&::-webkit-scrollbar-thumb]:border-[#f9fbfe] [&::-webkit-scrollbar-thumb]:bg-[#a8b8cf] [&::-webkit-scrollbar-thumb:hover]:bg-[#718aa9] [&::-webkit-scrollbar-track]:bg-transparent [.nb-workbook-sheet_&]:gap-0.5! [.nb-workbook-sheet_&]:bg-white [.nb-workbook-sheet_&]:py-1"
              aria-label={locale === 'fa' ? 'لایه‌های معنایی' : 'Semantic layers'}
            >
              {models.data
                ?.filter((model) => !term || matches(model.title) || model.id === openedModel)
                .map((model) => (
                  <div className={martEntryClassName} key={model.id}>
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      className={martTabClassName}
                      aria-expanded={openedModel === model.id}
                      onClick={() => setOpenedModel(openedModel === model.id ? null : model.id)}
                    >
                      <ChevronDown
                        size={13}
                        className="-rotate-90 group-aria-expanded/mart:rotate-0 rtl:rotate-90 rtl:group-aria-expanded/mart:rotate-0"
                        aria-hidden
                      />
                      <Table2 size={14} aria-hidden />
                      <bdi>{model.title}</bdi>
                    </Button>
                    {openedModel === model.id && (
                      <div className={martColumnsClassName}>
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
                            const tableLabel = table.display_name?.trim() || table.name;
                            const columns = table.columns
                              .filter(
                                (column) =>
                                  !term ||
                                  matches(model.title) ||
                                  matches(table.name) ||
                                  matches(tableLabel) ||
                                  matches(column.display_name?.trim() || column.name),
                              )
                              .map((column) => ({
                                ...column,
                                name: semanticFieldName(column.name, index),
                              }));
                            if (term && !columns.length) return null;
                            return (
                              <div
                                className="nb-workbook-semantic-table [.nb-workbook-semantic-table+&]:mt-2 [.nb-workbook-semantic-table+&]:border-t [.nb-workbook-semantic-table+&]:border-[#edf1f6] [.nb-workbook-semantic-table+&]:pt-2"
                                key={table.name}
                              >
                                <strong className="flex min-w-0 items-center gap-1.5 px-1.5 py-1.25 text-[11px] text-[#455b79] [&>bdi]:min-w-0 [&>bdi]:flex-1 [&>span]:flex-none [&>span]:rounded-lg [&>span]:bg-[#f0f4f9] [&>span]:px-1.5 [&>span]:py-px [&>span]:text-[10px] [&>span]:text-[#71809a]">
                                  <Table2 size={13} aria-hidden />
                                  <bdi
                                    className={term ? 'break-all whitespace-normal' : 'truncate'}
                                    title={tableLabel}
                                  >
                                    {tableLabel}
                                  </bdi>
                                  <span>{columns.length}</span>
                                </strong>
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
