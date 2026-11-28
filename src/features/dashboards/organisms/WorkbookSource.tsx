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
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useLocale } from 'use-intl';

import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { tableType } from '@/features/dashboards/lib/workbook-drag';
import { LocalColumnCombobox } from '@/features/dashboards/molecules/LocalColumnCombobox';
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
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

type JoinDraft = Omit<MartJoin, 'left' | 'right' | 'type'> & {
  sourceTable: string;
  pairs: { id: string; leftColumn: string; rightColumn: string }[];
};
type LinkPath = { d: string; x: number; y: number };
type DragPreview = { table: string; sourceTable: string; path: string };
type SourceNodePosition = { left: number; top: number };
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
const layoutSourceNodes = (base: string, joins: JoinDraft[]) => {
  const children = new Map<string, string[]>();
  joins.forEach((join, index) => {
    const parent = join.sourceTable || (index ? joins[index - 1].table : base);
    children.set(parent, [...(children.get(parent) ?? []), join.table]);
  });
  const positions = new Map<string, { depth: number; order: number }>();
  let leafCount = 0;
  let maxDepth = 0;
  const place = (name: string, depth: number): number => {
    maxDepth = Math.max(maxDepth, depth);
    const targets = children.get(name) ?? [];
    if (!targets.length) {
      const order = leafCount++;
      positions.set(name, { depth, order });
      return order;
    }
    const childOrders = targets.map((target) => place(target, depth + 1));
    const order = childOrders.reduce((sum, value) => sum + value, 0) / childOrders.length;
    positions.set(name, { depth, order });
    return order;
  };
  if (base) place(base, 0);
  const step = maxDepth ? Math.min(22, 72 / maxDepth) : 0;
  const result = new Map<string, SourceNodePosition>();
  // The configuration panel overlays the lower part of the canvas. Keep the
  // whole relationship tree inside the exposed diagram area above it.
  const visibleCanvasHeight = 55;
  positions.forEach(({ depth, order }, name) => {
    result.set(name, {
      left: 6 + depth * step,
      top: ((order + 0.5) / Math.max(leafCount, 1)) * visibleCanvasHeight,
    });
  });
  return result;
};
const fieldTypeIcon = (value: string) => {
  const type = value.replace(/^Nullable\(/, '').toLowerCase();
  if (type.startsWith('date')) return <CalendarDays size={15} aria-hidden />;
  if (type.startsWith('bool')) return <ToggleLeft size={15} aria-hidden />;
  if (/^(u?int|float|decimal)/.test(type)) return <Hash size={15} aria-hidden />;
  return <Type size={15} aria-hidden />;
};

export const WorkbookSource = () => {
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
  const [base, setBase] = useState('');
  const [baseColumns, setBaseColumns] = useState<MartColumn[]>([]);
  const [joins, setJoins] = useState<JoinDraft[]>([]);
  const [selected, setSelected] = useState('');
  const [tableNames, setTableNames] = useState<Record<string, string>>({});
  const [selectedConnection, setSelectedConnection] = useState('');
  const [detailsCollapsed, setDetailsCollapsed] = useState(false);
  const [martName, setMartName] = useState('');
  const [openedMart, setOpenedMart] = useState('');
  const [martToDelete, setMartToDelete] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [editingAlias, setEditingAlias] = useState('');
  const canvasRef = useRef<HTMLDivElement>(null);
  const catalogErrorRef = useRef<unknown>(null);
  const [linkPaths, setLinkPaths] = useState<LinkPath[]>([]);
  const [draggedTable, setDraggedTable] = useState('');
  const [dragPreview, setDragPreview] = useState<DragPreview | null>(null);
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
    queryKey: ['workbook-mart-columns', openedMart],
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
  const nodePositions = layoutSourceNodes(base, joins);
  const visibleTables = tables.filter((table) =>
    table.name.toLowerCase().includes(query.toLowerCase()),
  );
  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const measure = () => {
      const canvasRect = canvas.getBoundingClientRect();
      const nodes = Array.from(canvas.querySelectorAll<HTMLDivElement>('.nb-source-node'));
      const path = joins.map((join, index) => {
        const sourceName = join.sourceTable || (index ? joins[index - 1].table : base);
        const from = nodes.find((node) => node.dataset.table === sourceName);
        const to = nodes.find((node) => node.dataset.table === join.table);
        if (!from || !to) return { d: '', x: 0, y: 0 };
        const a = from.getBoundingClientRect();
        const b = to.getBoundingClientRect();
        const forward = a.left <= b.left;
        const x1 = (forward ? a.right : a.left) - canvasRect.left + canvas.scrollLeft;
        const x2 = (forward ? b.left : b.right) - canvasRect.left + canvas.scrollLeft;
        const y1 = a.top + a.height / 2 - canvasRect.top + canvas.scrollTop;
        const y2 = b.top + b.height / 2 - canvasRect.top + canvas.scrollTop;
        const bend = Math.max(24, Math.abs(x2 - x1) / 2);
        const direction = forward ? 1 : -1;
        const controlX1 = x1 + bend * direction;
        const controlX2 = x2 - bend * direction;
        const x = (x1 + 3 * controlX1 + 3 * controlX2 + x2) / 8;
        const y = (y1 + 3 * y1 + 3 * y2 + y2) / 8;
        return {
          d: `M ${x1} ${y1} C ${controlX1} ${y1}, ${controlX2} ${y2}, ${x2} ${y2}`,
          x,
          y,
        };
      });
      setLinkPaths(path);
    };
    measure();
    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(canvas);
    canvas.querySelectorAll('.nb-source-node').forEach((node) => {
      observer.observe(node);
    });
    canvas.addEventListener('scroll', measure);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener('scroll', measure);
    };
  }, [base, joins, selectedConnection]);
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
  const previewNearestConnection = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas || !draggedTable || !base) return;
    const rect = canvas.getBoundingClientRect();
    const targetX = event.clientX - rect.left + canvas.scrollLeft;
    const targetY = event.clientY - rect.top + canvas.scrollTop;
    const candidates = Array.from(
      canvas.querySelectorAll<HTMLDivElement>('.nb-source-node'),
    ).filter((node) => node.dataset.table !== draggedTable);
    const nearest = candidates
      .map((node) => {
        const bounds = node.getBoundingClientRect();
        return {
          node,
          distance: Math.hypot(
            bounds.left + bounds.width / 2 - event.clientX,
            bounds.top + bounds.height / 2 - event.clientY,
          ),
        };
      })
      .sort((first, second) => first.distance - second.distance)[0]?.node;
    const sourceTable = nearest?.dataset.table;
    if (!nearest || !sourceTable) return;
    const bounds = nearest.getBoundingClientRect();
    const sourceX =
      (event.clientX >= bounds.left + bounds.width / 2 ? bounds.right : bounds.left) -
      rect.left +
      canvas.scrollLeft;
    const sourceY = bounds.top + bounds.height / 2 - rect.top + canvas.scrollTop;
    const forward = targetX >= sourceX;
    const bend = Math.max(28, Math.abs(targetX - sourceX) * 0.45);
    const direction = forward ? 1 : -1;
    const path = `M ${sourceX} ${sourceY} C ${sourceX + bend * direction} ${sourceY}, ${targetX - bend * direction} ${targetY}, ${targetX} ${targetY}`;
    setDragPreview({ table: draggedTable, sourceTable, path });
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
        toast.success(fa ? 'مارت با موفقیت ساخته شد.' : 'Mart created successfully.');
        void queryClient.invalidateQueries({ queryKey: ['workbook-marts'] });
      })
      .catch(() => undefined);
  };
  return (
    <div className={fa ? 'nb-source nb-source-rtl' : 'nb-source'} dir={fa ? 'rtl' : 'ltr'}>
      <aside className="nb-source-sidebar">
        <div className="nb-source-section-title">
          <strong>{fa ? 'جدول‌ها' : 'Tables'}</strong>
          <Search size={15} aria-hidden />
        </div>
        <label className="nb-source-search">
          <Search size={15} aria-hidden />
          <Input
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
            placeholder={fa ? 'جست‌وجوی جدول' : 'Search tables'}
            aria-label={fa ? 'جست‌وجوی جدول' : 'Search tables'}
          />
        </label>
        <div className="nb-source-table-list">
          {!signedIn && (
            <p className="nb-source-message">
              {fa ? 'برای بارگذاری جدول‌ها وارد شوید.' : 'Sign in to load tables.'}
            </p>
          )}
          {catalog.isLoading && (
            <p className="nb-source-message">
              {fa ? 'در حال بارگذاری جدول‌ها…' : 'Loading tables…'}
            </p>
          )}
          {catalog.isError && (
            <p className="nb-source-message" role="alert">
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
                setDraggedTable(table.name);
              }}
              onDragEnd={() => {
                setDraggedTable('');
                setDragPreview(null);
              }}
              onClick={() => add(table.name)}
              title={table.name}
            >
              <Table2 size={14} />
              <bdi>{table.name}</bdi>
            </button>
          ))}
        </div>
      </aside>
      <main className="nb-source-main">
        <section
          className="nb-source-marts"
          aria-label={fa ? 'مارت‌های ساخته‌شده' : 'Created marts'}
        >
          <Button
            className="nb-source-mart-add"
            type="button"
            variant="outline"
            size="icon"
            aria-label={fa ? 'ساخت مارت جدید' : 'Add new mart'}
            title={fa ? 'ساخت مارت جدید' : 'Add new mart'}
            onClick={() => {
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
            }}
          >
            <Plus size={16} aria-hidden />
          </Button>
          {marts.isLoading && (
            <span className="nb-source-marts-message">{fa ? 'در حال بارگذاری…' : 'Loading…'}</span>
          )}
          {marts.isError && (
            <button
              className="nb-source-marts-message"
              type="button"
              onClick={() => void marts.refetch()}
            >
              {fa ? 'بارگذاری دوبارهٔ مارت‌ها' : 'Retry marts'}
            </button>
          )}
          {marts.data?.marts.length === 0 && (
            <span className="nb-source-marts-message">
              {fa ? 'هنوز مارتی ساخته نشده است.' : 'No marts have been created yet.'}
            </span>
          )}
          <div className="nb-source-mart-list">
            {marts.data?.marts.map((name) => (
              <div className="nb-source-mart-entry" key={name}>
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
                  }}
                  title={name}
                >
                  <bdi className="nb-source-mart-tab-name">{name}</bdi>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  className="nb-source-mart-delete"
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
            <div className="nb-source-mart-status" role="status">
              {martStatus.isLoading ? (
                fa ? (
                  'در حال دریافت وضعیت مارت…'
                ) : (
                  'Loading mart status…'
                )
              ) : martStatus.isError ? null : martStatus.data ? (
                <>
                  <bdi>{martStatus.data.table_name}</bdi> ·{' '}
                  {martStatus.data.ready ? (fa ? 'آماده' : 'Ready') : martStatus.data.status}{' '}
                  {martStatus.data.last_refresh_failed && (
                    <span>{fa ? '· آخرین به‌روزرسانی ناموفق بود' : '· Last refresh failed'}</span>
                  )}
                </>
              ) : null}
            </div>
          )}
        </section>
        <div className="nb-source-topbar nb-mart-topbar">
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
              <bdi className="nb-mart-heading-name">
                {martName || (fa ? 'مدل داده' : 'Data model')}
              </bdi>
            )}
          </h1>
          {base && (
            <Button
              className="nb-mart-edit-name"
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
            className="nb-mart-create"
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
        <div className="nb-source-workspace">
          <div
            ref={canvasRef}
            className="nb-source-canvas"
            onDragEnter={(event) => event.preventDefault()}
            onDragOver={previewNearestConnection}
            onDrop={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const name =
                event.dataTransfer.getData(tableType) || event.dataTransfer.getData('text/plain');
              if (name)
                add(name, dragPreview?.table === name ? dragPreview.sourceTable : undefined);
              setDraggedTable('');
              setDragPreview(null);
            }}
          >
            {!base && (
              <p className="nb-source-drop-hint">
                {fa ? 'جدول پایه را از فهرست به اینجا بکشید.' : 'Drag a base table here.'}
              </p>
            )}
            <svg
              className="nb-source-links"
              width="100%"
              height="100%"
              aria-label={fa ? 'ارتباط‌های جدول‌ها' : 'Table relationships'}
            >
              {dragPreview && <path className="nb-source-link-preview" d={dragPreview.path} />}
              {joins.map((join, index) => (
                <path
                  key={join.table}
                  d={linkPaths[index]?.d ?? ''}
                  data-invalid={
                    !joinValidity[index] ||
                    join.pairs.length > 1 ||
                    joinCheck(index)?.success === false
                  }
                />
              ))}
            </svg>
            {joins.map((join, index) => {
              const link = linkPaths[index];
              if (!link?.d) return null;
              const invalid =
                !joinValidity[index] ||
                join.pairs.length > 1 ||
                joinCheck(index)?.success === false;
              const description = invalid
                ? joinCheck(index)?.error ||
                  (join.pairs.length > 1
                    ? fa
                      ? 'خطا: سرویس مارت فقط یک جفت ستون را برای هر ارتباط می‌پذیرد'
                      : 'Error: mart API accepts one column pair per relationship'
                    : fa
                      ? 'خطا: ستون‌های ارتباط را تنظیم کنید'
                      : 'Error: configure the relationship columns')
                : fa
                  ? 'تنظیم ارتباط'
                  : 'Configure relationship';
              return (
                <button
                  key={join.table}
                  type="button"
                  className="nb-source-link-button"
                  data-invalid={invalid}
                  style={{
                    left: link.x - 12,
                    top: link.y - 12,
                    width: 24,
                    height: 24,
                  }}
                  title={description}
                  aria-label={`${description} ${join.table}`}
                  onClick={() => {
                    setSelected(join.table);
                    setSelectedConnection(join.table);
                  }}
                >
                  {invalid && <span aria-hidden="true">!</span>}
                  <span role="tooltip" className="nb-source-link-tooltip">
                    {description}
                  </span>
                </button>
              );
            })}
            {[base, ...joins.map((join) => join.table)].filter(Boolean).map((name) => (
              <div
                key={name}
                className="nb-source-node"
                data-table={name}
                data-selected={selected === name}
                style={{
                  left: `${nodePositions.get(name)?.left ?? 6}%`,
                  top: `${nodePositions.get(name)?.top ?? 50}%`,
                  transform: 'translateY(-50%)',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelected(name);
                    setSelectedConnection('');
                  }}
                  title={name}
                >
                  <bdi>{tableNames[name]?.trim() || name}</bdi>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`${fa ? 'حذف' : 'Remove'} ${name}`}
                  title={fa ? 'حذف جدول از بوم' : 'Remove table from canvas'}
                  onClick={() => remove(name)}
                >
                  <X size={12} />
                </Button>
              </div>
            ))}
          </div>
          {selectedTable && (
            <section
              className="nb-source-details nb-mart-details"
              data-collapsed={detailsCollapsed}
            >
              <button
                type="button"
                className="nb-mart-details-toggle"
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
              <div
                className={
                  selectedConnection
                    ? 'nb-mart-config nb-mart-config-connection'
                    : 'nb-mart-config nb-mart-config-table'
                }
              >
                {!selectedConnection && (
                  <div className="nb-mart-fields">
                    <div className="nb-mart-fields-top">
                      {selectedTable && (
                        <label>
                          {fa ? 'نام جدول فعلی' : 'Current table name'}
                          <Input
                            value={tableNames[selected] ?? selected}
                            onChange={(event) =>
                              setTableNames((current) => ({
                                ...current,
                                [selected]: event.currentTarget.value,
                              }))
                            }
                            dir={fa ? 'rtl' : 'ltr'}
                          />
                        </label>
                      )}
                    </div>
                    {selectedTable ? (
                      <div className="nb-mart-columns-scroll">
                        <table className="nb-mart-columns-table">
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
                                selectedOutput.find((item) => item.column === field.name)?.alias ??
                                field.name;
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
                                      <div className="nb-mart-field-alias">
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
                                    <span className="nb-mart-data-type">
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
                  <div className="nb-mart-joins">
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
                        <div className="nb-mart-join" key={join.table}>
                          <label className="nb-mart-join-source">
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
                          <div className="nb-mart-join-pairs">
                            {join.pairs.map((pair, pairIndex) => (
                              <div className="nb-mart-join-pair" key={pair.id}>
                                <div className="nb-mart-pair-field">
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
                                <div className="nb-mart-pair-field">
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
                                    className="nb-mart-pair-remove"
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
                              className="nb-mart-pair-add"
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
                          <div className="nb-mart-check">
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
      <Dialog
        open={Boolean(martToDelete)}
        onClose={() => setMartToDelete('')}
        className="nb-source-delete-dialog"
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
                  void queryClient.removeQueries({ queryKey: ['workbook-mart-columns', name] });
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
};
