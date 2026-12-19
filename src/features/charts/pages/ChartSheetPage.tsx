import { useMutation, useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from '@tanstack/react-router';
import { useEffect, useReducer, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { invalidateQueries, queryClient, removeQueries } from '@/app/query-client';
import { KEY_DASHBOARD_CHARTS } from '@/features/charts/api/chart-api';
import { isSheetReadyToSave } from '@/features/charts/lib/chart-design';
import {
  toChartSheet,
  toKpiChartCreate,
  toKpiChartUpdate,
} from '@/features/charts/lib/chart-mapping';
import { ChartEditorPage } from '@/features/charts/pages/ChartEditorPage';
import {
  createSemanticChart,
  getSemanticModelTables,
  semanticCatalogTable,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  blankSheet,
  defaultWorkbook,
  placeAxisField,
  reduceWorkbook,
  workbookHistory,
  workbookFilterLimit,
  type AxisShelf,
  type Sheet,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import {
  createKpiChart,
  deleteKpiChart,
  getKpiChart,
  updateKpiChart,
  type MartTableDetails,
} from '@/features/kpis/api/kpi-api';
import {
  KEY_KPI_CHART,
  KEY_KPI_CHARTS,
  KEY_KPI_DASHBOARDS,
  KEY_KPI_SHEETS,
  KEY_SEMANTIC_MODEL_TABLES,
  KEY_WORKBOOK_MART_COLUMNS,
} from '@/features/kpis/api/query-keys';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { createId } from '@/shared/lib/create-id';
import { toast } from '@/shared/lib/toast';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';

const nextSheetName = (sheets: Sheet[], format: (number: number) => string) => {
  let number = 1;
  while (sheets.some(({ name }) => name === format(number))) number++;
  return format(number);
};

export function ChartSheetPage({ chartId }: { chartId?: number }) {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  const [history, dispatch] = useReducer(reduceWorkbook, null, () =>
    workbookHistory({ ...defaultWorkbook(t('sheetNumber', { number: 1 })), sheets: [] }),
  );
  const workbook = history.current;
  const [draftSheetId] = useState(createId);
  const [saveMessage, setSaveMessage] = useState('');
  const [filterTarget, setFilterTarget] = useState<{
    field: CatalogField;
    condition?: WorkbookFilter;
  }>();
  const savedChart = useQuery({
    queryKey: [...KEY_KPI_CHART, chartId],
    queryFn: ({ signal }) => getKpiChart(chartId ?? 0, signal),
    enabled: chartId !== undefined,
    retry: false,
    refetchOnMount: 'always',
  });
  const openError = savedChart.isError
    ? savedChart.error instanceof Error
      ? savedChart.error.message
      : t('catalogRetry')
    : '';
  const activeSheetId = chartId
    ? workbook.sheets.find(({ savedChartId }) => savedChartId === chartId)?.id
    : draftSheetId;
  const sheet = activeSheetId ? workbook.sheets.find(({ id }) => id === activeSheetId) : undefined;
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: Boolean(sheet?.table) });
  const semanticId = sheet?.table.startsWith('semantic:') ? Number(sheet.table.slice(9)) : null;
  const semanticTables = useQuery({
    queryKey: [...KEY_SEMANTIC_MODEL_TABLES, semanticId],
    queryFn: ({ signal }) => getSemanticModelTables(semanticId ?? 0, signal),
    enabled: signedIn && semanticId !== null,
    retry: false,
  });
  const findTable = (name: string) =>
    (name.startsWith('semantic:')
      ? (() => {
          const id = Number(name.slice(9));
          const tables =
            id === semanticId
              ? semanticTables.data
              : queryClient.getQueryData<Awaited<ReturnType<typeof getSemanticModelTables>>>([
                  'semantic-model-tables',
                  id,
                ]);
          return tables ? semanticCatalogTable(id, tables) : undefined;
        })()
      : catalog.data?.find(({ name: tableName }) => tableName === name)) ??
    queryClient.getQueryData<MartTableDetails>([...KEY_WORKBOOK_MART_COLUMNS, name]);
  const dimension = signedIn
    ? findTable(sheet?.table ?? '')?.columns.find(({ name }) => name === sheet?.dimension)
    : undefined;
  const canSave = isSheetReadyToSave(sheet);
  const saveChart = useMutation({
    mutationFn: (savedSheet: Sheet) => {
      if (!canSave) throw new Error(t('chartSaveIncomplete'));
      const table = findTable(savedSheet.table);
      const dimensionTypes = Object.fromEntries(
        [savedSheet.dimension, ...savedSheet.additionalDimensions.map(({ column }) => column)]
          .filter(Boolean)
          .map((column) => [column, table?.columns.find((item) => item.name === column)?.type]),
      );
      if (savedSheet.savedChartId)
        return updateKpiChart(
          savedSheet.savedChartId,
          toKpiChartUpdate(savedSheet, dimension?.type, dimensionTypes),
        );
      const chart = toKpiChartCreate(savedSheet, dimension?.type, dimensionTypes);
      const id = /^semantic:(\d+)$/.exec(savedSheet.table)?.[1];
      return id ? createSemanticChart(Number(id), chart) : createKpiChart(chart);
    },
    onSuccess: (created, savedSheet) => {
      void invalidateQueries(KEY_DASHBOARD_CHARTS);
      dispatch({ type: 'syncSavedChart', sheetId: savedSheet.id, chartId: created.id });
      setSaveMessage(t(savedSheet.savedChartId ? 'chartUpdated' : 'chartSaved'));
      toast.success(t(savedSheet.savedChartId ? 'chartUpdated' : 'chartSaved'));
      if (!savedSheet.savedChartId)
        void navigate({
          to: '/$locale/reports/sheet/$sheetId',
          params: { locale, sheetId: String(created.id) },
          replace: true,
        });

      void invalidateQueries(KEY_KPI_CHARTS);
      void invalidateQueries(KEY_KPI_SHEETS);
      void invalidateQueries(KEY_KPI_DASHBOARDS);
      void invalidateQueries([...KEY_KPI_CHART, created.id]);
    },
    onError: (error) => {
      setSaveMessage(error.message);
      toast.error(error.message || t('chartSaveFailed'));
    },
  });
  const removeChart = useMutation({
    mutationFn: (savedChartId: number) => deleteKpiChart(savedChartId),
    onSuccess: (_, savedChartId) => {
      void invalidateQueries(KEY_DASHBOARD_CHARTS);
      if (sheet) dispatch({ type: 'syncSavedChart', sheetId: sheet.id });
      setSaveMessage(t('chartDeleted'));
      toast.success(t('chartDeleted'));
      void invalidateQueries(KEY_KPI_CHARTS);
      void invalidateQueries(KEY_KPI_SHEETS);
      void invalidateQueries(KEY_KPI_DASHBOARDS);
      removeQueries([...KEY_KPI_CHART, savedChartId]);
    },
    onError: (error) => {
      setSaveMessage(error.message);
      toast.error(error.message || t('chartDeleteFailed'));
    },
  });

  useEffect(() => {
    if (chartId) return;
    dispatch({
      type: 'edit',
      update: (current) =>
        current.sheets.some(({ id }) => id === draftSheetId)
          ? current
          : {
              ...current,
              sheets: [
                ...current.sheets,
                blankSheet(
                  draftSheetId,
                  nextSheetName(current.sheets, (number) => t('sheetNumber', { number })),
                ),
              ],
            },
    });
  }, [chartId, draftSheetId, t]);

  useEffect(() => {
    if (!chartId || !savedChart.isFetchedAfterMount || !savedChart.data) return;
    const existing = workbook.sheets.find((item) => item.savedChartId === chartId);
    const mapped = existing ?? toChartSheet(savedChart.data.chart, createId());
    if (!existing) {
      dispatch({
        type: 'edit',
        update: (current) => ({ ...current, sheets: [...current.sheets, mapped] }),
      });
    }
  }, [chartId, savedChart.data, savedChart.isFetchedAfterMount, workbook.sheets]);

  const editSheet = (patch: Partial<Sheet>) => {
    if (!sheet) return;
    dispatch({
      type: 'edit',
      update: (current) => ({
        ...current,
        sheets: current.sheets.map((item) => (item.id === sheet.id ? { ...item, ...patch } : item)),
      }),
    });
  };
  const updateSheet = (update: (current: Sheet) => Sheet) => {
    if (!sheet) return;
    dispatch({
      type: 'edit',
      update: (current) => {
        const active = current.sheets.find(({ id }) => id === sheet.id);
        if (!active) return current;
        const updated = update(active);
        if (updated === active) return current;
        return {
          ...current,
          tables: current.tables.includes(updated.table)
            ? current.tables
            : [...current.tables, updated.table],
          sheets: current.sheets.map((item) => (item.id === sheet.id ? updated : item)),
        };
      },
    });
  };
  const assignColumn = (field: CatalogField, shelf: AxisShelf | 'filters') => {
    if (!sheet || !signedIn) return;
    const table = findTable(field.table);
    const column = table?.columns.find(({ name }) => name === field.column);
    if (!table || !column) return;
    if (shelf === 'filters') {
      setFilterTarget({ field });
      return;
    }
    setFilterTarget(undefined);
    updateSheet((active) => ({
      ...placeAxisField(active, table.name, column, shelf, field.granularity),
      semanticModelId: table.name.startsWith('semantic:') ? Number(table.name.slice(9)) : undefined,
    }));
  };
  const targetColumn =
    signedIn && filterTarget
      ? findTable(filterTarget.field.table)?.columns.find(
          ({ name }) => name === filterTarget.field.column,
        )
      : undefined;
  const filterEditor =
    sheet && filterTarget
      ? {
          field: filterTarget.field,
          type: targetColumn?.type ?? '',
          condition: filterTarget.condition,
          error: !targetColumn
            ? t('filterColumnUnavailable')
            : sheet.table && sheet.table !== filterTarget.field.table
              ? t('filterSameTable')
              : sheet.filters.length >= workbookFilterLimit && !filterTarget.condition
                ? t('filterLimit')
                : undefined,
        }
      : undefined;
  const applyFilters = (incoming: WorkbookFilter[]) => {
    if (!sheet || !filterEditor || filterEditor.error) return;
    const { table } = filterEditor.field;
    const condition = filterEditor.condition;
    updateSheet((active) => {
      if (active.table && active.table !== table) return active;
      if (condition && !active.filters.includes(condition)) return active;
      const replacedColumns = new Set(incoming.map(({ column }) => column));
      const filters = [
        ...active.filters.filter((item) =>
          incoming.length > 1 ? !replacedColumns.has(item.column) : item !== condition,
        ),
        ...incoming,
      ];
      if (filters.length > workbookFilterLimit) return active;
      if (JSON.stringify(active.filters) === JSON.stringify(filters)) return active;
      return {
        ...active,
        table,
        filters,
        semanticModelId: table.startsWith('semantic:') ? Number(table.slice(9)) : undefined,
      };
    });
    setFilterTarget(undefined);
  };
  const handleShortcuts = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.code === 'KeyS') {
      event.preventDefault();
      if (sheet && canSave && !saveChart.isPending && !removeChart.isPending) {
        setSaveMessage('');
        saveChart.mutate(sheet);
      }
      return;
    }
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, select, [contenteditable="true"]')
    )
      return;
    if (event.code === 'KeyZ' || event.code === 'KeyY') {
      event.preventDefault();
      dispatch({ type: event.shiftKey || event.code === 'KeyY' ? 'redo' : 'undo' });
      setFilterTarget(undefined);
    }
  };

  return (
    <div
      className="nb-workbook nb-workbook-detail-view flex h-dvh flex-col overflow-hidden bg-white font-['Vazirmatn_Variable',Tahoma,sans-serif] text-[13px] leading-[1.35] text-(--nb-text) [--nb-accent:#2647b1] [--nb-border:#d2dae4] [--nb-muted:#52627a] [--nb-text:#202d42] rtl:text-sm rtl:leading-normal"
      onKeyDown={handleShortcuts}
    >
      {openError ? (
        <p role="alert" className="p-6">
          {openError}
        </p>
      ) : sheet ? (
        <ChartEditorPage
          sheet={sheet}
          dimensionType={dimension?.type}
          filterEditor={filterEditor}
          canSave={canSave}
          saving={saveChart.isPending}
          deleting={removeChart.isPending}
          saveMessage={saveMessage}
          saveMessageIsError={saveChart.isError || removeChart.isError}
          deleteError={removeChart.isError ? removeChart.error.message : undefined}
          onBack={() => void navigate({ to: '/$locale/reports/sheet', params: { locale } })}
          onSave={() => {
            setSaveMessage('');
            saveChart.mutate(sheet);
          }}
          onDelete={(onSuccess) => {
            if (!sheet.savedChartId) return;
            setSaveMessage('');
            removeChart.mutate(sheet.savedChartId, { onSuccess });
          }}
          onAssignColumn={assignColumn}
          onAggregationChange={(field, aggregation) =>
            updateSheet((active) =>
              field === 'measure'
                ? {
                    ...active,
                    aggregation,
                    ...(aggregation !== 'sum' ? { measureOperator: '', otherField: '' } : {}),
                  }
                : {
                    ...active,
                    aggregation: 'count',
                    measure: '',
                    measureOperator: '',
                    otherField: '',
                  },
            )
          }
          onClearAxis={(field) =>
            editSheet({
              [field]: '',
              ...(field === 'dimension'
                ? { additionalDimensions: [], dimensionGranularity: 'exact' as const }
                : {}),
              ...(field === 'measure'
                ? { aggregation: 'count', measureOperator: '', otherField: '' }
                : {}),
            })
          }
          onEdit={editSheet}
          onConfigureFilter={(condition) =>
            setFilterTarget({
              field: { table: sheet.table, column: condition.column },
              condition,
            })
          }
          onApplyFilter={(condition) => applyFilters([condition])}
          onApplyFilterRange={applyFilters}
          onCancelFilter={() => setFilterTarget(undefined)}
          onRemoveFilter={(condition) => {
            setFilterTarget(undefined);
            editSheet({ filters: sheet.filters.filter((item) => item !== condition) });
          }}
        />
      ) : (
        <div
          className="grid min-h-0 flex-1 grid-cols-[15rem_minmax(0,1fr)] gap-3 overflow-auto p-2 max-[680px]:grid-cols-1"
          aria-busy="true"
        >
          <span className="sr-only">{t('loading')}</span>
          <div className="min-h-64 [&_[role=status]]:h-full [&_[role=status]]:grid-cols-1! [&_[role=status]>div]:h-full!">
            <LoadingSkeleton isPending count={1} />
          </div>
          <div className="grid min-h-0 min-w-0 grid-cols-[minmax(13rem,16rem)_minmax(0,1fr)] gap-3 max-[760px]:grid-cols-1 rtl:grid-cols-[minmax(0,1fr)_minmax(13rem,16rem)] max-[760px]:rtl:grid-cols-1">
            <div className="grid content-start gap-3 max-[760px]:order-none rtl:order-last [&_[role=status]]:grid-cols-1!">
              <div className="[&_[role=status]>div]:h-44!">
                <LoadingSkeleton isPending count={1} />
              </div>
              <div className="[&_[role=status]>div]:h-96!">
                <LoadingSkeleton isPending count={1} />
              </div>
              <div className="[&_[role=status]>div]:h-24!">
                <LoadingSkeleton isPending count={1} />
              </div>
            </div>
            <div className="flex min-h-0 min-w-0 flex-col gap-1 [&_[role=status]]:grid-cols-1!">
              <div className="grid gap-1 [&_[role=status]>div]:h-10!">
                <LoadingSkeleton isPending count={1} />
                <LoadingSkeleton isPending count={1} />
                <LoadingSkeleton isPending count={1} />
              </div>
              <div className="min-h-88 flex-1 [&_[role=status]]:h-full [&_[role=status]>div]:h-full!">
                <LoadingSkeleton isPending count={1} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ChartSheetDetailPage() {
  const { sheetId } = useParams({ from: '/$locale/reports/sheet/$sheetId' });
  return (
    <div>
      <ChartSheetPage key={sheetId} chartId={Number(sheetId)} />
    </div>
  );
}
