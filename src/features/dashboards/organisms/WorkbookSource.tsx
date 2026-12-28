import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Database,
  Hash,
  Pencil,
  Plus,
  Search,
  Trash2,
  Table2,
  ToggleLeft,
  Type,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from 'use-intl';

import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { tableType } from '@/features/dashboards/lib/workbook-drag';
import { LocalColumnCombobox } from '@/features/dashboards/molecules/LocalColumnCombobox';
import { MartFlowCanvas } from '@/features/dashboards/molecules/MartFlowCanvas';
import {
  checkMartJoin,
  createMart,
  deleteMart,
  getMartColumns,
  getMartStatus,
  listMarts,
  type KpiTable,
  type MartColumn,
  type MartJoin,
} from '@/features/kpis/api/kpi-api';
import { KEY_WORKBOOK_MART_COLUMNS } from '@/features/kpis/api/query-keys';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SearchInput } from '@/shared/ui/atoms/search-input/search-input';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

const martConfigClassName = `nb-mart-config grid min-h-0 grid-cols-1 content-start group-data-[collapsed=true]/details:hidden [@media(max-width:900px)]:block [&_h2]:mb-[0.6rem] [&_h2]:text-[0.85rem] [&_h2]:font-semibold [&_label]:grid [&_label]:gap-1 [&_label]:text-[0.76rem] [&_input:not([type=checkbox])]:min-h-[1.9rem] [&_input:not([type=checkbox])]:w-full [&_input:not([type=checkbox])]:rounded [&_input:not([type=checkbox])]:border-[#b9c3d0] [&_input:not([type=checkbox])]:bg-white`;

const sourceStyle1 = `grid grid-cols-2 gap-1 border-b border-[#d5dfec] bg-[#edf2f9] p-[0.4rem] [&>button]:flex [&>button]:min-w-0 [&>button]:min-h-8 [&>button]:items-center [&>button]:justify-center [&>button]:gap-[0.35rem] [&>button]:px-[0.4rem] [&>button]:py-1 [&>button]:rounded-[0.35rem] [&>button]:border [&>button]:border-transparent [&>button]:text-[0.7rem] [&>button]:font-bold [&>button]:cursor-pointer [&>button[aria-pressed=true]]:border-[#b9ccea] [&>button[aria-pressed=true]]:bg-white! [&>button[aria-pressed=true]]:text-[#1d5aad]! [&>button[aria-pressed=true]]:shadow-[0_1px_5px_#1c3d6c18]`;

const sourceStyle2 = `h-10 min-h-10 max-h-10 shrink-0 mx-[0.7rem] my-[0.55rem] flex items-center gap-[0.4rem] border border-[#cfd5de] bg-white px-2 [&_input]:min-h-[1.8rem]! [&_input]:p-[0.15rem]! [&_input]:border-0! [&_input]:bg-white! [&_input]:shadow-none! [&_input]:text-[0.8rem]!`;

const sourceStyle3 = `min-h-16 flex-1 overflow-auto px-2 py-[0.15rem] [&>button]:flex [&>button]:w-full [&>button]:items-center [&>button]:gap-[0.55rem] [&>button]:px-[0.55rem] [&>button]:py-[0.35rem] [&>button]:border-0 [&>button]:bg-transparent [&>button]:text-start [&>button]:cursor-grab [&>button:hover]:bg-[#e7eef7] [&>button[aria-pressed=true]]:bg-[#e4efff]! [&>button[aria-pressed=true]]:text-[#174a9d]! [&_bdi]:truncate`;

const sourceStyle6 = `grid flex-1 min-h-20 min-w-0 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_auto_minmax(0,1fr)_auto] content-start items-start gap-[0.3rem] overflow-hidden border-t border-[#c8d0dc] bg-[#f5f8fc] px-2 py-[0.45rem] text-start text-xs`;

const sourceStyle11 = `flex w-full min-w-0 items-stretch [&>button:first-child]:relative [&>button:first-child]:flex [&>button:first-child]:min-w-0 [&>button:first-child]:flex-1 [&>button:first-child]:items-center [&>button:first-child]:gap-[0.4rem] [&>button:first-child]:rounded-[0.4rem] [&>button:first-child]:border [&>button:first-child]:border-[#d5e0ee] [&>button:first-child]:bg-white! [&>button:first-child]:px-[0.65rem] [&>button:first-child]:py-1 [&>button:first-child]:text-start [&>button:first-child]:text-[#33445f]! [&>button:first-child[aria-pressed=true]]:border-[#9dbbe6] [&>button:first-child[aria-pressed=true]]:bg-[#eaf2ff]! [&>button:first-child[aria-pressed=true]]:text-[#174a9d]! [&>button:first-child[aria-pressed=true]]:font-semibold`;

const sourceStyle16 = `overflow-auto p-5 [.nb-source-rtl_&]:[direction:rtl] [.nb-source-rtl_&]:text-right [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:text-[0.9rem] [&_ul]:grid [&_ul]:max-w-168 [&_ul]:list-none [&_ul]:gap-[0.35rem] [&_ul]:m-0 [&_ul]:p-0 [&_li]:flex [&_li]:justify-between [&_li]:gap-4 [&_li]:rounded-[0.35rem] [&_li]:border [&_li]:border-[#d5e0ee] [&_li]:bg-white [&_li]:px-[0.7rem] [&_li]:py-2`;

const sourceStyle17 = `flex items-center justify-start gap-4 px-4 py-[0.7rem] [.nb-source-rtl_&]:[direction:rtl] [&>h1]:m-0 [&>h1]:flex [&>h1]:min-w-0 [&>h1]:flex-[0_1_auto] [&>h1]:items-center [&>h1]:gap-[0.55rem] [&>h1]:text-[1.35rem] [&>h1]:font-medium [@media(max-width:800px)]:[&>h1]:text-[0.95rem] [&_input]:h-8! [&_input]:w-[min(24vw,22rem)]! [&_input]:min-w-48 [&_input]:border-transparent! [&_input]:bg-transparent! [&_input]:[font:inherit] [&_input]:text-start [&_input:hover]:border-[#b9c3d0]! [&_input:focus]:bg-white!`;

const sourceStyle22 = `group/details relative col-start-1 row-start-1 z-1 grid h-[43%] min-h-0 min-w-0 w-full self-end grid-rows-[minmax(0,1fr)] border-t border-[#cfd5de] bg-[#fafafa] pb-0! shadow-[0_-2px_8px_#17233b12] data-[collapsed=true]:h-9! data-[collapsed=true]:min-h-9! data-[collapsed=true]:overflow-hidden [.nb-source-rtl_&]:[direction:rtl]`;

const sourceStyle27 = `w-full table-fixed border-separate border-spacing-0 [&_th]:sticky [&_th]:top-0 [&_th]:z-2 [&_th]:bg-[#edf2f8] [&_th]:text-[0.74rem] [&_th]:text-[#42536b] [&_th]:text-start [&_th:first-child]:w-18 [&_th:last-child]:w-64 [&_:is(th,td)]:truncate [&_:is(th,td)]:border-b [&_:is(th,td)]:border-[#dfe5ed] [&_:is(th,td)]:px-[0.6rem] [&_:is(th,td)]:py-[0.48rem] [&_td_label]:inline-flex [&_input[type=checkbox]]:size-[0.9rem] [&_input[type=checkbox]]:appearance-none [&_input[type=checkbox]]:rounded-[0.2rem] [&_input[type=checkbox]]:border [&_input[type=checkbox]]:border-[#9caabd] [&_input[type=checkbox]]:bg-white [&_input[type=checkbox]:checked]:bg-[#244cc2] [&_input[type=checkbox]:checked]:border-[#244cc2] [&_input[type=checkbox]:checked]:after:content-['✓'] [&_input[type=checkbox]:checked]:after:block [&_input[type=checkbox]:checked]:after:text-center [&_input[type=checkbox]:checked]:after:text-white [&_input[type=checkbox]:checked]:after:text-[0.76rem] [&_input[type=checkbox]:checked]:after:leading-3`;

const sourceStyle28 = `flex min-w-0 items-center justify-end gap-[0.3rem] [direction:ltr] [&>bdi]:truncate [&>bdi]:text-[#42536b] [&>button]:grid [&>button]:size-[1.45rem] [&>button]:flex-none [&>button]:place-items-center [&>button]:rounded-[0.2rem] [&>button]:border-0 [&>button]:bg-transparent! [&>button]:text-[#66748a]! [&>button:hover]:bg-[#e7eef7]! [&>button:hover]:text-[#244cc2]!`;

const sourceStyle37 = `col-span-full flex flex-wrap items-center gap-2 [&>button]:min-h-[1.9rem] [&>button]:rounded [&>button]:border [&>button]:border-[#244cc2] [&>button]:bg-white [&>button]:px-2 [&>button]:py-[0.2rem] [&>button]:text-[#244cc2] [&>button:disabled]:opacity-50`;

type JoinDraft = Omit<MartJoin, 'left' | 'right' | 'type'> & {
  sourceTable: string;
  pairs: { id: string; leftColumn: string; rightColumn: string }[];
};
const identifier = /^[A-Za-z_][A-Za-z0-9_]*$/;
const sourceTable = (table: KpiTable) =>
  table.name.endsWith('_current') && /ReplacingMergeTree/i.test(table.engine);
const defaultAlias = (name: string) =>
  name
    .replace(/_current$/, '')
    .replace(/^farzad_/, '')
    .slice(0, 100);
const defaultColumns = (table: KpiTable, used: Set<string> = new Set()): MartColumn[] => {
  const prefix = `${defaultAlias(table.name)}_`;
  return table.columns.map(({ name }) => {
    let alias = name;
    if (used.has(alias)) alias = `${prefix}${name}`.slice(0, 100);
    let suffix = 2;
    while (used.has(alias))
      alias = `${`${prefix}${name}`.slice(0, 100 - String(suffix).length - 1)}_${suffix++}`;
    used.add(alias);
    return { column: name, alias };
  });
};
const fieldTypeIcon = (value: string) => {
  const type = value.replace(/^Nullable\(/, '').toLowerCase();
  if (type.startsWith('date')) return <CalendarDays size={15} aria-hidden />;
  if (type.startsWith('bool')) return <ToggleLeft size={15} aria-hidden />;
  if (/^(u?int|float|decimal)/.test(type)) return <Hash size={15} aria-hidden />;
  return <Type size={15} aria-hidden />;
};

export function WorkbookSource({
  martId,
  onSelectMart,
  onCreateNew,
}: {
  martId?: string;
  onSelectMart?: (id: string) => void;
  onCreateNew?: () => void;
}) {
  const fa = useLocale() === 'fa';
  const { signedIn, catalog } = useWorkbookCatalog();
  const queryClient = useQueryClient();
  const marts = useQuery({
    queryKey: ['workbook-marts'],
    queryFn: ({ signal }) => listMarts(signal),
    enabled: signedIn,
    retry: false,
  });
  const tables = useMemo(() => (catalog.data ?? []).filter(sourceTable), [catalog.data]);
  const [query, setQuery] = useState('');
  const [sidebarView, setSidebarView] = useState<'new' | 'saved'>(
    martId === undefined ? 'new' : 'saved',
  );
  const [base, setBase] = useState(martId ?? '');
  const [baseColumns, setBaseColumns] = useState<MartColumn[]>([]);
  const [joins, setJoins] = useState<JoinDraft[]>([]);
  const [selected, setSelected] = useState(martId ?? '');
  const [tableNames, setTableNames] = useState<Record<string, string>>({});
  const [selectedConnection, setSelectedConnection] = useState('');
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [martName, setMartName] = useState(martId ?? '');
  const [openedMart, setOpenedMart] = useState(martId ?? '');
  const [martToDelete, setMartToDelete] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [editingAlias, setEditingAlias] = useState('');
  const catalogErrorRef = useRef<unknown>(null);
  const mutation = useMutation({ mutationFn: createMart });
  const deleteMutation = useMutation({ mutationFn: deleteMart });
  const checkMutation = useMutation({ mutationFn: checkMartJoin });
  const martStatus = useQuery({
    queryKey: ['workbook-mart-status', openedMart],
    queryFn: ({ signal }) => getMartStatus(openedMart, signal),
    enabled: signedIn && !!openedMart,
    retry: false,
  });
  const martColumns = useQuery({
    queryKey: [...KEY_WORKBOOK_MART_COLUMNS, openedMart],
    queryFn: ({ signal }) => getMartColumns(openedMart, signal),
    enabled: signedIn && !!openedMart,
    retry: false,
  });
  useEffect(() => {
    if (!openedMart || !martColumns.data) return;
    setBaseColumns(martColumns.data.columns.map(({ name }) => ({ column: name, alias: name })));
  }, [openedMart, martColumns.data]);
  useEffect(() => {
    if (!catalog.isError) {
      catalogErrorRef.current = null;
      return;
    }
    if (catalogErrorRef.current === catalog.error) return;
    catalogErrorRef.current = catalog.error;
    toast.error(
      catalog.error instanceof Error
        ? catalog.error.message
        : fa
          ? 'بارگذاری جدول‌ها انجام نشد.'
          : 'Could not load tables.',
    );
  }, [catalog.error, catalog.isError, fa]);
  const [checks, setChecks] = useState<
    Record<string, { key: string; error: string; success: boolean }>
  >({});
  const baseTable = tables.find((table) => table.name === base);
  const selectedTable =
    tables.find((table) => table.name === selected) ??
    (openedMart === selected && martColumns.data
      ? {
          name: martColumns.data.name,
          engine: martColumns.data.engine,
          columns: martColumns.data.columns,
        }
      : undefined);
  const selectedJoinIndex = joins.findIndex((join) => join.table === selectedConnection);
  const selectedJoin = joins[selectedJoinIndex];
  const selectedJoinSource = selectedJoin?.sourceTable ?? base;
  const visibleTables = tables.filter((table) =>
    table.name.toLowerCase().includes(query.toLowerCase()),
  );
  const add = (name: string, requestedSource?: string) => {
    const table = tables.find((item) => item.name === name);
    if (!table) return;
    mutation.reset();
    if (!base) {
      setBase(name);
      setBaseColumns(defaultColumns(table));
      setMartName(name);
      setEditingName(false);
    } else if (name !== base && !joins.some((join) => join.table === name)) {
      const alias = defaultAlias(name);
      // New tables branch from the root by default. The join editor can point
      // them at any earlier table when a chained relationship is intended.
      const sourceName =
        requestedSource && [base, ...joins.map((join) => join.table)].includes(requestedSource)
          ? requestedSource
          : base;
      const used = new Set(
        [...baseColumns, ...joins.flatMap((join) => join.columns)].map((column) => column.alias),
      );
      setJoins((current) => [
        ...current,
        {
          table: name,
          alias,
          sourceTable: sourceName,
          pairs: [{ id: crypto.randomUUID(), leftColumn: '', rightColumn: '' }],
          columns: defaultColumns(table, used),
        },
      ]);
    }
    setSelected(name);
    setSelectedConnection('');
  };
  const remove = (name: string) => {
    mutation.reset();
    if (name === base) {
      setBase('');
      setBaseColumns([]);
      setJoins([]);
      setSelected('');
      setSelectedConnection('');
      setMartName('');
      setEditingName(false);
    } else {
      const removedIndex = joins.findIndex((join) => join.table === name);
      setJoins((current) => current.filter((join) => join.table !== name));
      setChecks({});
      if (removedIndex >= 0) setChecks({});
      if (selected === name) setSelected(base);
      if (selectedConnection === name) setSelectedConnection('');
    }
  };
  const resetDraft = () => {
    setOpenedMart('');
    setBase('');
    setBaseColumns([]);
    setJoins([]);
    setSelected('');
    setSelectedConnection('');
    setMartName('');
    setEditingName(false);
    setChecks({});
    mutation.reset();
    checkMutation.reset();
  };
  const updateJoin = (index: number, patch: Partial<JoinDraft>) => {
    mutation.reset();
    setChecks({});
    setJoins((current) =>
      current.map((join, position) => (position === index ? { ...join, ...patch } : join)),
    );
  };
  const updateJoinPair = (
    index: number,
    pairIndex: number,
    patch: Partial<JoinDraft['pairs'][number]>,
  ) => {
    mutation.reset();
    setChecks({});
    setJoins((current) =>
      current.map((join, position) =>
        position === index
          ? {
              ...join,
              pairs: join.pairs.map((pair, pairPosition) =>
                pairPosition === pairIndex ? { ...pair, ...patch } : pair,
              ),
            }
          : join,
      ),
    );
  };
  const toggleColumn = (name: string) => {
    mutation.reset();
    const used = new Set(
      [...baseColumns, ...joins.flatMap((join) => join.columns)].map((item) => item.alias),
    );
    const update = (current: MartColumn[], prefix: string) =>
      current.some((item) => item.column === name)
        ? current.filter((item) => item.column !== name)
        : [
            ...current,
            { column: name, alias: used.has(name) ? `${prefix}${name}`.slice(0, 100) : name },
          ];
    if (selected === base) setBaseColumns((current) => update(current, ''));
    else {
      const index = joins.findIndex((join) => join.table === selected);
      if (index >= 0)
        updateJoin(index, { columns: update(joins[index].columns, `${joins[index].alias}_`) });
    }
  };
  const changeColumnAlias = (name: string, alias: string) => {
    mutation.reset();
    if (selected === base)
      setBaseColumns((current) =>
        current.map((item) => (item.column === name ? { ...item, alias } : item)),
      );
    else {
      const index = joins.findIndex((join) => join.table === selected);
      if (index >= 0)
        updateJoin(index, {
          columns: joins[index].columns.map((item) =>
            item.column === name ? { ...item, alias } : item,
          ),
        });
    }
  };
  const selectedOutput =
    selected === base
      ? baseColumns
      : (joins.find((join) => join.table === selected)?.columns ?? []);
  const aliases = [...baseColumns, ...joins.flatMap((join) => join.columns)].map(
    (item) => item.alias,
  );
  const aliasesValid =
    aliases.every((alias) => identifier.test(alias) && alias.length <= 100) &&
    new Set(aliases).size === aliases.length;
  const joinValidity = joins.map((join, index) => {
    const leftTable = tables.find((table) => table.name === (join.sourceTable || base));
    const rightTable = tables.find((table) => table.name === join.table);
    const sourceExistsBefore =
      join.sourceTable === base ||
      joins.slice(0, index).some((previous) => previous.table === join.sourceTable);
    return (
      sourceExistsBefore &&
      identifier.test(join.alias) &&
      join.alias !== 'source' &&
      join.alias.length <= 100 &&
      !joins.slice(0, index).some((previous) => previous.alias === join.alias) &&
      join.pairs.length === 1 &&
      join.pairs.every(
        (pair) =>
          leftTable?.columns.some((field) => field.name === pair.leftColumn) &&
          rightTable?.columns.some((field) => field.name === pair.rightColumn),
      )
    );
  });
  const joinsValid = joinValidity.every(Boolean);
  const sourceAlias = (sourceTableName: string) =>
    sourceTableName === base
      ? 'source'
      : (joins.find((join) => join.table === sourceTableName)?.alias ?? '');
  const joinPayload = (limit: number): MartJoin[] =>
    joins.slice(0, limit).map(({ pairs, sourceTable, ...join }) => ({
      ...join,
      columns: [],
      type: 'LEFT',
      left: `${sourceAlias(sourceTable || base)}.${pairs[0].leftColumn}`,
      right: `${join.alias}.${pairs[0].rightColumn}`,
    }));
  const checkKey = (index: number) => JSON.stringify({ base, joins: joinPayload(index + 1) });
  const joinCheck = (index: number) =>
    checks[joins[index].table]?.key === checkKey(index) ? checks[joins[index].table] : undefined;
  const checkConnection = async (index: number) => {
    if (
      !joinValidity.slice(0, index + 1).every(Boolean) ||
      joins.slice(0, index + 1).some((join) => join.pairs.length !== 1)
    ) {
      toast.error(
        fa
          ? 'برای هر ارتباط دقیقاً یک جفت ستون معتبر انتخاب کنید.'
          : 'Select exactly one valid column pair for each connection.',
      );
      return;
    }
    const join = joins[index];
    const key = checkKey(index);
    try {
      await checkMutation.mutateAsync({ table_name: base, joins: joinPayload(index + 1) });
      setChecks((current) => ({ ...current, [join.table]: { key, error: '', success: true } }));
      toast.success(fa ? 'ارتباط معتبر است.' : 'Connection is valid.');
    } catch (error) {
      setChecks((current) => ({
        ...current,
        [join.table]: {
          key,
          error: error instanceof Error ? error.message : String(error),
          success: false,
        },
      }));
    }
  };
  const apiMartName = martName.startsWith('mart_') ? martName : `mart_${martName}`;
  const submit = () => {
    if (!baseTable) return;
    const outputCount =
      baseColumns.length + joins.reduce((count, join) => count + join.columns.length, 0);
    const validationMessage =
      !/^mart_[A-Za-z_][A-Za-z0-9_]*$/.test(apiMartName) || apiMartName.length > 100
        ? fa
          ? 'نام مارت معتبر نیست.'
          : 'Enter a valid mart name.'
        : outputCount === 0
          ? fa
            ? 'حداقل یک ستون خروجی انتخاب کنید.'
            : 'Select at least one output column.'
          : outputCount > 100
            ? fa
              ? 'حداکثر ۱۰۰ ستون خروجی مجاز است.'
              : 'A mart supports at most 100 output columns.'
            : !aliasesValid
              ? fa
                ? 'نام ستون‌های خروجی باید یکتا و معتبر باشد.'
                : 'Output aliases must be valid and unique.'
              : !joinsValid
                ? fa
                  ? 'برای هر ارتباط یک جفت ستون معتبر انتخاب کنید.'
                  : 'Select a valid column pair for each connection.'
                : joins.some((_, index) => joinCheck(index)?.success !== true)
                  ? fa
                    ? 'پیش از ساخت مارت، ارتباط‌ها را بررسی کنید.'
                    : 'Validate each connection before creating the mart.'
                  : '';
    if (validationMessage) {
      toast.error(validationMessage);
      return;
    }
    if (mutation.isPending) return;
    void mutation
      .mutateAsync({
        name: apiMartName,
        table_name: base,
        columns: baseColumns,
        joins: joins.map(({ pairs, sourceTable, ...join }) => ({
          ...join,
          type: 'LEFT' as const,
          left: `${sourceAlias(sourceTable || base)}.${pairs[0].leftColumn}`,
          right: `${join.alias}.${pairs[0].rightColumn}`,
        })),
        refresh_interval_seconds: 300,
      })
      .then((result) => {
        setMartName(result.table_name);
        setOpenedMart(result.table_name);
        setBase(result.table_name);
        setBaseColumns([]);
        setJoins([]);
        setSelected(result.table_name);
        setSidebarView('saved');
        onSelectMart?.(result.table_name);
        toast.success(fa ? 'مارت با موفقیت ساخته شد.' : 'Mart created successfully.');
        void queryClient.invalidateQueries({ queryKey: ['workbook-marts'] });
      })
      .catch(() => undefined);
  };
  return (
    <div
      className={`nb-source grid h-full min-h-0 bg-white text-[0.82rem] text-[#223047] [direction:ltr] ${fa ? 'nb-source-rtl grid-cols-[minmax(0,1fr)_17rem] [@media(max-width:800px)]:grid-cols-[minmax(0,1fr)_11rem]' : 'grid-cols-[17rem_minmax(0,1fr)] [@media(max-width:800px)]:grid-cols-[11rem_minmax(0,1fr)]'}`}
      dir={fa ? 'rtl' : 'ltr'}
    >
      <aside className="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col border-e border-[#cfd5de] bg-[#f8f8f8] [.nb-source-rtl_&]:col-start-2 [.nb-source-rtl_&]:[direction:rtl]">
        <div
          className={sourceStyle1}
          role="tablist"
          aria-label={fa ? 'نمای مارت‌ها' : 'Mart views'}
        >
          <button
            type="button"
            role="tab"
            aria-selected={sidebarView === 'new'}
            aria-pressed={sidebarView === 'new'}
            onClick={() => {
              if (sidebarView === 'saved') resetDraft();
              setSidebarView('new');
              if (sidebarView === 'saved') onCreateNew?.();
            }}
          >
            <Plus size={14} aria-hidden />
            {fa ? 'مارت جدید' : 'New mart'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sidebarView === 'saved'}
            aria-pressed={sidebarView === 'saved'}
            onClick={() => setSidebarView('saved')}
          >
            <Database size={14} aria-hidden />
            {fa ? 'مارت‌های موجود' : 'Existing marts'}
          </button>
        </div>
        {sidebarView === 'new' && (
          <>
            <div className="flex min-h-10 items-center justify-between border-b border-[#d4d8df] px-[0.8rem] py-[0.45rem] text-[0.87rem]">
              <strong>{fa ? 'جدول‌ها' : 'Tables'}</strong>
              <Search size={15} aria-hidden />
            </div>
            <label className={sourceStyle2}>
              <Search size={15} aria-hidden />
              <SearchInput
                className="h-full! max-h-full! min-h-0!"
                value={query}
                onChange={(event) => setQuery(event.currentTarget.value)}
                placeholder={fa ? 'جست‌وجوی جدول' : 'Search tables'}
                aria-label={fa ? 'جست‌وجوی جدول' : 'Search tables'}
              />
            </label>
            <div className={sourceStyle3}>
              {!signedIn && (
                <p className="p-[0.6rem]">
                  {fa ? 'برای بارگذاری جدول‌ها وارد شوید.' : 'Sign in to load tables.'}
                </p>
              )}
              {catalog.isLoading && (
                <p className="p-[0.6rem]">{fa ? 'در حال بارگذاری جدول‌ها…' : 'Loading tables…'}</p>
              )}
              {catalog.isError && (
                <p className="p-[0.6rem]" role="alert">
                  {fa ? 'بارگذاری جدول‌ها انجام نشد.' : 'Could not load tables.'}{' '}
                  <button type="button" onClick={() => void catalog.refetch()}>
                    {fa ? 'تلاش دوباره' : 'Retry'}
                  </button>
                </p>
              )}
              {visibleTables.map((table) => (
                <button
                  key={table.name}
                  type="button"
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData(tableType, table.name);
                    event.dataTransfer.setData('text/plain', table.name);
                  }}
                  onClick={() => add(table.name)}
                  title={table.name}
                >
                  <Table2 size={14} />
                  <bdi>{table.name}</bdi>
                </button>
              ))}
            </div>
          </>
        )}
        {sidebarView === 'saved' && (
          <section
            className={sourceStyle6}
            aria-label={fa ? 'مارت‌های ساخته‌شده' : 'Created marts'}
          >
            <strong className="self-center text-[0.79rem] text-[#2e496d]">
              {fa ? 'مارت‌های ساخته‌شده' : 'Created marts'}
            </strong>
            <Button
              className="col-start-2 row-start-1 size-[1.65rem]! flex-none self-center p-0!"
              type="button"
              variant="outline"
              size="icon"
              aria-label={fa ? 'ساخت مارت جدید' : 'Add new mart'}
              title={fa ? 'ساخت مارت جدید' : 'Add new mart'}
              onClick={() => {
                resetDraft();
                setSidebarView('new');
              }}
            >
              <Plus size={16} aria-hidden />
            </Button>
            {marts.isLoading && (
              <span className="col-span-full row-start-2 self-start text-[#66748a]">
                {fa ? 'در حال بارگذاری…' : 'Loading…'}
              </span>
            )}
            {marts.isError && (
              <button
                className="col-span-full row-start-2 self-start text-[#66748a]"
                type="button"
                onClick={() => void marts.refetch()}
              >
                {fa ? 'بارگذاری دوبارهٔ مارت‌ها' : 'Retry marts'}
              </button>
            )}
            {marts.data?.marts.length === 0 && (
              <span className="col-span-full row-start-2 self-start text-[#66748a]">
                {fa ? 'هنوز مارتی ساخته نشده است.' : 'No marts have been created yet.'}
              </span>
            )}
            <div className="col-span-full row-start-3 grid min-h-0 content-start gap-[0.3rem] overflow-auto">
              {marts.data?.marts.map((name) => (
                <div className={sourceStyle11} key={name}>
                  <button
                    type="button"
                    aria-pressed={openedMart === name}
                    aria-current={openedMart === name ? 'page' : undefined}
                    onClick={() => {
                      setOpenedMart(name);
                      setBase(name);
                      setBaseColumns([]);
                      setJoins([]);
                      setSelected(name);
                      setSelectedConnection('');
                      setMartName(name);
                      mutation.reset();
                      onSelectMart?.(name);
                    }}
                    title={name}
                  >
                    <bdi className="truncate [direction:ltr]">{name}</bdi>
                  </button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="size-[1.55rem]! flex-none self-center p-0! text-[#70809a]! hover:text-[#b42318]!"
                    aria-label={`${fa ? 'حذف مارت' : 'Delete mart'} ${name}`}
                    title={fa ? 'حذف مارت' : 'Delete mart'}
                    disabled={deleteMutation.isPending}
                    onClick={() => setMartToDelete(name)}
                  >
                    <Trash2 size={13} aria-hidden />
                  </Button>
                </div>
              ))}
            </div>
            {openedMart && (
              <div className="col-span-full row-start-4 self-center text-[#52627b]" role="status">
                {martStatus.isLoading ? (
                  fa ? (
                    'در حال دریافت وضعیت مارت…'
                  ) : (
                    'Loading mart status…'
                  )
                ) : martStatus.isError ? (
                  <span role="alert">
                    {martStatus.error instanceof Error
                      ? martStatus.error.message
                      : fa
                        ? 'دریافت وضعیت مارت انجام نشد.'
                        : 'Could not load mart status.'}
                  </span>
                ) : martStatus.data ? (
                  <>
                    <bdi>{martStatus.data.table_name}</bdi> ·{' '}
                    {martStatus.data.ready ? (fa ? 'آماده' : 'Ready') : martStatus.data.status}{' '}
                    {martStatus.data.description && <span>· {martStatus.data.description}</span>}{' '}
                    {martStatus.data.last_refresh_failed && (
                      <span>{fa ? '· آخرین به‌روزرسانی ناموفق بود' : '· Last refresh failed'}</span>
                    )}
                  </>
                ) : null}
              </div>
            )}
          </section>
        )}
      </aside>
      {sidebarView === 'saved' ? (
        <main className="col-start-2 row-start-1 grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden [.nb-source-rtl_&]:col-start-1">
          <div className={sourceStyle17}>
            <h1>
              <Database size={17} />
              {openedMart || (fa ? 'مارت‌های موجود' : 'Existing marts')}
            </h1>
          </div>
          <div className={sourceStyle16}>
            {!openedMart ? (
              <p>{fa ? 'یک مارت از فهرست انتخاب کنید.' : 'Select a mart from the list.'}</p>
            ) : (
              <>
                {martStatus.isLoading && (
                  <p role="status">{fa ? 'در حال دریافت وضعیت مارت…' : 'Loading mart status…'}</p>
                )}
                {martStatus.isError && (
                  <p role="alert">
                    {martStatus.error instanceof Error
                      ? martStatus.error.message
                      : fa
                        ? 'دریافت وضعیت مارت انجام نشد.'
                        : 'Could not load mart status.'}
                  </p>
                )}
                {martStatus.data && (
                  <p role="status">
                    {martStatus.data.ready ? (fa ? 'آماده' : 'Ready') : martStatus.data.status}
                    {martStatus.data.description ? ` · ${martStatus.data.description}` : ''}
                  </p>
                )}
                {martColumns.isLoading && (
                  <p role="status">{fa ? 'در حال بارگذاری ستون‌ها…' : 'Loading columns…'}</p>
                )}
                {martColumns.isError && (
                  <p role="alert">
                    {martColumns.error instanceof Error
                      ? martColumns.error.message
                      : fa
                        ? 'بارگذاری ستون‌ها انجام نشد.'
                        : 'Could not load columns.'}{' '}
                    <Button
                      type="button"
                      variant="ghost"
                      size="auto"
                      onClick={() => void martColumns.refetch()}
                    >
                      {fa ? 'تلاش دوباره' : 'Retry'}
                    </Button>
                  </p>
                )}
                {martColumns.data && (
                  <section aria-label={fa ? 'ستون‌های مارت' : 'Mart columns'}>
                    <h2>{fa ? 'ستون‌ها' : 'Columns'}</h2>
                    <ul>
                      {martColumns.data.columns.map((column) => (
                        <li key={column.name}>
                          <bdi>{column.name}</bdi>
                          <span>{column.type}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
        </main>
      ) : (
        <main className="col-start-2 row-start-1 grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)] overflow-hidden [.nb-source-rtl_&]:col-start-1">
          <div className={sourceStyle17}>
            <h1>
              <Database size={17} />
              {editingName ? (
                <Input
                  aria-label={fa ? 'نام مارت' : 'Mart name'}
                  value={martName}
                  onChange={(event) => {
                    mutation.reset();
                    setMartName(event.currentTarget.value);
                  }}
                  onBlur={() => setEditingName(false)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === 'Escape') setEditingName(false);
                  }}
                  dir={fa ? 'rtl' : 'ltr'}
                  autoFocus
                />
              ) : (
                <bdi className="max-w-[min(40vw,35rem)] truncate [direction:ltr]">
                  {martName || (fa ? 'مدل داده' : 'Data model')}
                </bdi>
              )}
            </h1>
            {base && sidebarView === 'new' && (
              <Button
                className="grid! size-[1.7rem]! place-items-center border-0! bg-transparent! p-0! text-[#65738a]! hover:bg-[#e7eef7]! hover:text-[#244cc2]!"
                type="button"
                variant="ghost"
                size="icon"
                aria-label={fa ? 'ویرایش نام مارت' : 'Edit mart name'}
                title={fa ? 'ویرایش نام مارت' : 'Edit mart name'}
                onClick={() => setEditingName(true)}
              >
                <Pencil size={15} />
              </Button>
            )}
            <Button
              className="grid! size-8! place-items-center rounded-[0.25rem]! border border-[#b9c3d0]! bg-white! p-0! text-[#244cc2]! hover:bg-[#e7eef7]! disabled:opacity-45"
              type="button"
              variant="outline"
              size="icon"
              disabled={!baseTable || mutation.isPending}
              onClick={submit}
              title={fa ? 'ساخت مارت' : 'Create mart'}
              aria-label={
                mutation.isPending
                  ? fa
                    ? 'در حال ساخت مارت'
                    : 'Creating mart'
                  : fa
                    ? 'ساخت مارت'
                    : 'Create mart'
              }
            >
              <Check size={18} />
            </Button>
          </div>
          <div className="nb-source-workspace grid h-full min-h-0 min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)]">
            <MartFlowCanvas
              base={base}
              joins={joins}
              selected={selected}
              names={tableNames}
              invalid={joins.map(
                (join, index) =>
                  !joinValidity[index] ||
                  join.pairs.length > 1 ||
                  joinCheck(index)?.success === false,
              )}
              descriptions={joins.map((join, index) =>
                !joinValidity[index] || join.pairs.length > 1 || joinCheck(index)?.success === false
                  ? joinCheck(index)?.error ||
                    (fa ? 'ستون‌های ارتباط را تنظیم کنید' : 'Configure relationship columns')
                  : fa
                    ? 'تنظیم ارتباط'
                    : 'Configure relationship',
              )}
              onAdd={add}
              onSelectTable={(name) => {
                setSelected(name);
                setSelectedConnection('');
              }}
              onSelectJoin={(name) => {
                setSelected(name);
                setSelectedConnection(name);
              }}
              onRemove={remove}
            />
            {selectedTable && (
              <section className={sourceStyle22} data-collapsed={detailsCollapsed}>
                <button
                  type="button"
                  className="absolute top-[0.3rem] right-[0.35rem] z-3 grid size-[1.55rem] cursor-pointer place-items-center rounded border border-[#cbd5e1] bg-white p-0 text-[#334155] hover:bg-[#eef3f8]"
                  aria-label={
                    detailsCollapsed
                      ? fa
                        ? 'باز کردن تنظیمات'
                        : 'Expand settings'
                      : fa
                        ? 'جمع کردن تنظیمات'
                        : 'Collapse settings'
                  }
                  aria-expanded={!detailsCollapsed}
                  title={
                    detailsCollapsed
                      ? fa
                        ? 'باز کردن تنظیمات'
                        : 'Expand settings'
                      : fa
                        ? 'جمع کردن تنظیمات'
                        : 'Collapse settings'
                  }
                  onClick={() => setDetailsCollapsed((current) => !current)}
                >
                  {detailsCollapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
                <div className={martConfigClassName}>
                  {!selectedConnection && (
                    <div className="flex min-h-0 min-w-0 flex-col overflow-hidden border-e border-[#d4d8df] p-3 pb-1">
                      <div className="mb-[0.65rem] flex flex-none items-center justify-start gap-4 pr-[2.2rem] [&_input]:w-[min(26rem,40vw)]! [&>label]:flex [&>label]:items-center [&>label]:gap-2">
                        {selectedTable && (
                          <label>
                            {fa ? 'نام جدول فعلی' : 'Current table name'}
                            <Input
                              value={tableNames[selected] ?? selected}
                              onChange={(event) => {
                                const value = event.currentTarget.value;
                                setTableNames((current) => ({ ...current, [selected]: value }));
                              }}
                              dir={fa ? 'rtl' : 'ltr'}
                            />
                          </label>
                        )}
                      </div>
                      {selectedTable ? (
                        <div className="min-h-0 flex-1 overflow-auto">
                          <table className={sourceStyle27}>
                            <thead>
                              <tr>
                                <th scope="col">{fa ? 'انتخاب' : 'Include'}</th>
                                <th scope="col">
                                  {fa ? 'نام فیلد در جدول منبع' : 'Source field name'}
                                </th>
                                <th scope="col">{fa ? 'نام نهایی' : 'Final name'}</th>
                                <th scope="col">{fa ? 'نوع داده' : 'Data type'}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {selectedTable.columns.map((field) => {
                                const checked = selectedOutput.some(
                                  (item) => item.column === field.name,
                                );
                                const alias =
                                  selectedOutput.find((item) => item.column === field.name)
                                    ?.alias ?? field.name;
                                const editKey = `${selected}.${field.name}`;
                                return (
                                  <tr key={field.name}>
                                    <td>
                                      <label>
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() => toggleColumn(field.name)}
                                          aria-label={`${fa ? 'افزودن' : 'Include'} ${field.name}`}
                                        />
                                      </label>
                                    </td>
                                    <td>
                                      <bdi>{field.name}</bdi>
                                    </td>
                                    <td>
                                      {checked ? (
                                        <div className={sourceStyle28}>
                                          {editingAlias === editKey ? (
                                            <Input
                                              aria-label={`${fa ? 'نام خروجی' : 'Output alias'} ${field.name}`}
                                              value={alias}
                                              onChange={(event) =>
                                                changeColumnAlias(
                                                  field.name,
                                                  event.currentTarget.value,
                                                )
                                              }
                                              onBlur={() => setEditingAlias('')}
                                              onKeyDown={(event) => {
                                                if (event.key === 'Enter' || event.key === 'Escape')
                                                  setEditingAlias('');
                                              }}
                                              autoFocus
                                              dir={fa ? 'rtl' : 'ltr'}
                                            />
                                          ) : (
                                            <bdi title={alias}>{alias}</bdi>
                                          )}
                                          <button
                                            type="button"
                                            aria-label={`${fa ? 'ویرایش نام خروجی' : 'Edit output alias'} ${field.name}`}
                                            title={fa ? 'ویرایش نام خروجی' : 'Edit output alias'}
                                            onClick={() => setEditingAlias(editKey)}
                                          >
                                            <Pencil size={13} />
                                          </button>
                                        </div>
                                      ) : (
                                        <span>—</span>
                                      )}
                                    </td>
                                    <td>
                                      <span className="inline-flex items-center gap-[0.4rem] text-[#4e6483] [direction:ltr] [&>svg]:flex-none [&>svg]:text-[#2875b9]">
                                        {fieldTypeIcon(field.type)}
                                        <bdi>{field.type}</bdi>
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <p>{fa ? 'جدولی را انتخاب کنید.' : 'Select a table.'}</p>
                      )}
                    </div>
                  )}
                  {selectedConnection && (
                    <div className="min-w-0 overflow-auto border-e border-[#d4d8df] p-3 pb-1">
                      <h2>
                        {fa ? 'ارتباط' : 'Connection'} <bdi>{selectedJoinSource}</bdi>{' '}
                        {fa ? 'با' : 'with'} <bdi>{selectedJoin?.table}</bdi>
                      </h2>
                      {joins.map((join, index) => {
                        if (join.table !== selectedConnection) return null;
                        const leftTable = tables.find(
                          (table) => table.name === (join.sourceTable || base),
                        );
                        const rightTable = tables.find((table) => table.name === join.table);
                        return (
                          <div
                            className="grid grid-cols-1 gap-2 border-b border-[#d4d8df] pt-2 pb-3 [&>label]:w-[min(100%,30rem)]"
                            key={join.table}
                          >
                            <label className="col-span-full">
                              {fa ? 'جدول مبدأ' : 'Source table'}
                              <LocalColumnCombobox
                                label={fa ? 'جدول مبدأ' : 'Source table'}
                                value={join.sourceTable || base}
                                options={[base, ...joins.slice(0, index).map((item) => item.table)]}
                                onChange={(value) =>
                                  updateJoin(index, {
                                    sourceTable: value,
                                    pairs: join.pairs.map((pair) => ({ ...pair, leftColumn: '' })),
                                  })
                                }
                                placeholder={fa ? 'انتخاب جدول مبدأ' : 'Select source table'}
                                emptyText={fa ? 'جدولی پیدا نشد' : 'No tables found'}
                              />
                            </label>
                            <label>
                              {fa ? 'نام مستعار' : 'Alias'}
                              <Input
                                value={join.alias}
                                dir={fa ? 'rtl' : 'ltr'}
                                onChange={(event) =>
                                  updateJoin(index, { alias: event.currentTarget.value })
                                }
                              />
                            </label>
                            <div className="grid min-w-0 gap-[0.6rem] overflow-visible">
                              {join.pairs.map((pair, pairIndex) => (
                                <div
                                  className="grid grid-cols-[repeat(2,minmax(0,1fr))_auto] items-end gap-2 [&_label]:min-w-0"
                                  key={pair.id}
                                >
                                  <div className="grid min-w-0 gap-1">
                                    <span>{fa ? 'ستون سمت چپ' : 'Left column'}</span>
                                    <LocalColumnCombobox
                                      label={fa ? 'ستون سمت چپ' : 'Left column'}
                                      value={pair.leftColumn}
                                      options={leftTable?.columns.map((field) => field.name) ?? []}
                                      onChange={(value) =>
                                        updateJoinPair(index, pairIndex, { leftColumn: value })
                                      }
                                      placeholder={
                                        fa ? 'جست‌وجو و انتخاب ستون' : 'Search and select column'
                                      }
                                      emptyText={fa ? 'ستونی پیدا نشد' : 'No columns found'}
                                    />
                                  </div>
                                  <div className="grid min-w-0 gap-1">
                                    <span>{fa ? 'ستون سمت راست' : 'Right column'}</span>
                                    <LocalColumnCombobox
                                      label={fa ? 'ستون سمت راست' : 'Right column'}
                                      value={pair.rightColumn}
                                      options={rightTable?.columns.map((field) => field.name) ?? []}
                                      onChange={(value) =>
                                        updateJoinPair(index, pairIndex, { rightColumn: value })
                                      }
                                      placeholder={
                                        fa ? 'جست‌وجو و انتخاب ستون' : 'Search and select column'
                                      }
                                      emptyText={fa ? 'ستونی پیدا نشد' : 'No columns found'}
                                    />
                                  </div>
                                  {join.pairs.length > 1 && (
                                    <button
                                      type="button"
                                      className="inline-flex min-h-[1.9rem] w-fit cursor-pointer items-center justify-center gap-[0.35rem] rounded border border-[#b9c3d0] bg-white px-2 py-[0.2rem] text-[#244cc2]"
                                      aria-label={fa ? 'حذف جفت ستون' : 'Remove column pair'}
                                      title={fa ? 'حذف جفت ستون' : 'Remove column pair'}
                                      onClick={() =>
                                        updateJoin(index, {
                                          pairs: join.pairs.filter(
                                            (_, position) => position !== pairIndex,
                                          ),
                                        })
                                      }
                                    >
                                      <X size={15} />
                                    </button>
                                  )}
                                </div>
                              ))}
                              <button
                                type="button"
                                className="inline-flex min-h-[1.9rem] w-fit cursor-pointer items-center justify-center gap-[0.35rem] rounded border border-[#b9c3d0] bg-white px-2 py-[0.2rem] text-[#244cc2]"
                                title={fa ? 'افزودن جفت ستون' : 'Add column pair'}
                                onClick={() =>
                                  updateJoin(index, {
                                    pairs: [
                                      ...join.pairs,
                                      { id: crypto.randomUUID(), leftColumn: '', rightColumn: '' },
                                    ],
                                  })
                                }
                              >
                                <Plus size={15} />
                                {fa ? 'افزودن جفت ستون' : 'Add column pair'}
                              </button>
                            </div>
                            <div className={sourceStyle37}>
                              <button
                                type="button"
                                disabled={checkMutation.isPending}
                                onClick={() => void checkConnection(index)}
                              >
                                {checkMutation.isPending
                                  ? fa
                                    ? 'در حال بررسی…'
                                    : 'Checking…'
                                  : fa
                                    ? 'بررسی ارتباط'
                                    : 'Check connection'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {!joins.length && (
                        <p>
                          {fa
                            ? 'جدول دیگری را به بوم اضافه کنید تا ارتباط آن را تنظیم کنید.'
                            : 'Add another table to configure its relationship.'}
                        </p>
                      )}
                      {joins.length > 0 && !joins.some((join) => join.table === selected) && (
                        <p>
                          {fa
                            ? 'برای تنظیم ارتباط، جدول پیوست را در بوم انتخاب کنید.'
                            : 'Select a joined table on the canvas to configure its relationship.'}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        </main>
      )}
      <Dialog
        open={Boolean(martToDelete)}
        onClose={() => setMartToDelete('')}
        className="[&>footer]:justify-start"
      >
        <header>
          <DialogTitle>{fa ? 'حذف مارت' : 'Delete mart'}</DialogTitle>
        </header>
        <p>{fa ? `آیا مارت «${martToDelete}» حذف شود؟` : `Delete mart “${martToDelete}”?`}</p>
        <footer>
          <Button
            type="button"
            variant="outline"
            onClick={() => setMartToDelete('')}
            disabled={deleteMutation.isPending}
          >
            {fa ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={deleteMutation.isPending}
            onClick={() => {
              const name = martToDelete;
              if (!name) return;
              void deleteMutation
                .mutateAsync(name)
                .then(() => {
                  toast.success(fa ? 'مارت حذف شد.' : 'Mart deleted.');
                  void queryClient.invalidateQueries({ queryKey: ['workbook-marts'] });
                  void queryClient.removeQueries({
                    queryKey: [...KEY_WORKBOOK_MART_COLUMNS, name],
                  });
                  if (openedMart === name) {
                    setOpenedMart('');
                    setBase('');
                    setBaseColumns([]);
                    setJoins([]);
                    setSelected('');
                    setSelectedConnection('');
                    setMartName('');
                  }
                  setMartToDelete('');
                })
                .catch(() => undefined);
            }}
          >
            {deleteMutation.isPending ? (fa ? 'در حال حذف…' : 'Deleting…') : fa ? 'حذف' : 'Delete'}
          </Button>
        </footer>
      </Dialog>
    </div>
  );
}
