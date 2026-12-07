import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import {
  ArrowLeft,
  BarChart3,
  ChartArea,
  ChartLine,
  ChartPie,
  Circle,
  Play,
  RefreshCw,
  Pencil,
  Save,
  Settings2,
  Shapes,
  Square,
  Table2,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  getSemanticModelTables,
  semanticCatalogTable,
} from '@/features/dashboards/api/saved-semantic-models';
import {
  blankSheet,
  chartTypes,
  dimensionGranularities,
  isDateColumn,
  defaultWorkbook,
  axisField,
  placeAxisField,
  type AxisShelf,
  type Chart,
  reduceWorkbook,
  workbookHistory,
  workbookFilterLimit,
  workbookFilterOperators,
  type Sheet,
  type Workbook,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { readWorkbook, saveWorkbook } from '@/features/dashboards/lib/workbook-storage';
import { DashboardOverview } from '@/features/dashboards/organisms/DashboardOverview';
import { SavedDashboardPanel } from '@/features/dashboards/organisms/SavedDashboardPanel';
import { WorkbookAxisShelf } from '@/features/dashboards/organisms/WorkbookAxisShelf';
import { WorkbookDashboard } from '@/features/dashboards/organisms/WorkbookDashboard';
import { WorkbookFilterShelf } from '@/features/dashboards/organisms/WorkbookFilterShelf';
import { WorkbookResult } from '@/features/dashboards/organisms/WorkbookResult';
import { WorkbookSemanticLayer } from '@/features/dashboards/organisms/WorkbookSemanticLayer';
import { WorkbookSource } from '@/features/dashboards/organisms/WorkbookSource';
import { WorkbookTableCatalog } from '@/features/dashboards/organisms/WorkbookTableCatalog';
import {
  createKpiChart,
  deleteKpiChart,
  getKpiChart,
  listKpiDashboards,
  type KpiChartType,
  type MartTableDetails,
} from '@/features/kpis/api/kpi-api';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';

const chartIcons: Record<Chart, LucideIcon> = {
  automatic: Play,
  bar: BarChart3,
  line: ChartLine,
  area: ChartArea,
  square: Square,
  circle: Circle,
  shape: Shapes,
  table: Table2,
  pie: ChartPie,
};

export const LocalWorkbookPage = ({
  initialView = 'dashboard',
  semanticModelId,
  martId,
}: {
  initialView?: string;
  semanticModelId?: number;
  martId?: string;
}) => {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';
  const reportDashboardId = routePath.match(/^\/reports\/dashboard\/(\d+)\/?$/)?.[1];
  const reportSheetId = routePath.match(/^\/reports\/sheet\/(\d+)\/?$/)?.[1];
  const home = useTranslations('dashboardHome');
  const [history, dispatch] = useReducer(reduceWorkbook, null, () => {
    const defaults = defaultWorkbook(t('workbook'), t('sheetNumber', { number: 1 }));
    const saved = readWorkbook();
    return workbookHistory(
      saved ? { ...saved, sheets: saved.sheets.length ? saved.sheets : defaults.sheets } : defaults,
    );
  });
  const workbook = history.current;
  const persistedWorkbook = useRef(workbook);
  const [selectedView, setView] = useState(() =>
    reportDashboardId
      ? `saved-dashboard:${reportDashboardId}`
      : reportSheetId
        ? 'loading-sheet'
        : initialView,
  );
  const dashboards = useQuery({
    queryKey: ['kpi-dashboards'],
    queryFn: ({ signal }) => listKpiDashboards(signal),
  });
  const savedDashboardId = selectedView.startsWith('saved-dashboard:')
    ? Number(selectedView.slice(16))
    : null;
  const savedDashboard = dashboards.data?.find(({ id }) => id === savedDashboardId);
  const draft = savedDashboard ? workbook.dashboardDrafts[String(savedDashboard.id)] : undefined;
  const activeDashboardWorkbook: Workbook = draft
    ? { ...workbook, ...draft }
    : { ...workbook, dashboard: [], dashboardCards: {}, dashboardNotes: [], refreshSeconds: 0 };
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [filterTarget, setFilterTarget] = useState<{
    sheetId: string;
    field: CatalogField;
    condition?: WorkbookFilter;
  }>();
  const sheet = workbook.sheets.find(({ id }) => id === selectedView);
  const { signedIn, catalog } = useWorkbookCatalog({ enabled: Boolean(sheet?.table) });
  const semanticId = sheet?.table.startsWith('semantic:') ? Number(sheet.table.slice(9)) : null;
  const semanticTables = useQuery({
    queryKey: ['semantic-model-tables', semanticId],
    queryFn: ({ signal }) => getSemanticModelTables(semanticId ?? 0, signal),
    enabled: signedIn && semanticId !== null,
    retry: false,
  });
  const queryClient = useQueryClient();
  const [chartSaveMessage, setChartSaveMessage] = useState('');
  const [dashboardSaveMessage, setDashboardSaveMessage] = useState('');
  const [dashboardEditing, setDashboardEditing] = useState(false);
  const [chartOpenError, setChartOpenError] = useState('');
  const [confirmChartDelete, setConfirmChartDelete] = useState(false);
  const canSaveChart = Boolean(
    (sheet?.widgetTitle || sheet?.name)?.trim() &&
    sheet?.table &&
    (sheet.dimension || sheet.measure) &&
    (sheet.aggregation === 'count' || sheet.measure) &&
    parseChartInfo(sheet.infoJson),
  );
  const saveChart = useMutation({
    mutationFn: async (sheet: Sheet) => {
      if (!canSaveChart) throw new Error(t('chartSaveIncomplete'));
      const chartType: KpiChartType =
        sheet.chart === 'line' || sheet.chart === 'area'
          ? 'line'
          : sheet.chart === 'pie'
            ? 'pie'
            : sheet.chart === 'table'
              ? 'table'
              : 'bar';
      return createKpiChart({
        title: (sheet.widgetTitle || sheet.name).trim(),
        description: sheet.description.trim(),
        table_name: sheet.table,
        dimension: sheet.dimension,
        ...(sheet.dimension && dimension && isDateColumn(dimension.type)
          ? { dimension_granularity: sheet.dimensionGranularity }
          : {}),
        ...(sheet.measure ? { measure: sheet.measure } : {}),
        aggregation: sheet.aggregation,
        filters: sheet.filters,
        limit: 100,
        info: {
          ...parseChartInfo(sheet.infoJson),
          chart_type: chartType,
          x_label: sheet.xAxisTitle,
          y_label: sheet.yAxisTitle,
        },
      });
    },
    onSuccess: (created, savedSheet) => {
      dispatch({ type: 'syncSavedChart', sheetId: savedSheet.id, chartId: created.id });
      setChartSaveMessage(t('chartSaved'));
      void navigate({
        to: '/$locale/reports/sheet/$sheetId',
        params: { locale, sheetId: String(created.id) },
        replace: true,
      });
      void queryClient.invalidateQueries({ queryKey: ['kpi-charts'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
    onError: (error) =>
      setChartSaveMessage(
        sheet?.table.startsWith('semantic:')
          ? `${t('semanticChartSaveUnsupported')} ${error.message}`
          : error.message,
      ),
  });
  const removeChart = useMutation({
    mutationFn: async ({ chartId }: { sheetId: string; chartId: number }) =>
      deleteKpiChart(chartId),
    onSuccess: (_, { sheetId }) => {
      dispatch({ type: 'syncSavedChart', sheetId });
      setChartSaveMessage(t('chartDeleted'));
      void queryClient.invalidateQueries({ queryKey: ['kpi-charts'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-dashboards'] });
    },
    onError: (error) => setChartSaveMessage(error.message),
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
    queryClient.getQueryData<MartTableDetails>(['workbook-mart-columns', name]);
  const dimension = signedIn
    ? findTable(sheet?.table ?? '')?.columns.find(({ name }) => name === sheet?.dimension)
    : undefined;
  const view =
    reportSheetId && !sheet
      ? 'loading-sheet'
      : selectedView === 'source' ||
          selectedView === 'semantic' ||
          selectedView === 'reports' ||
          sheet ||
          savedDashboard
        ? selectedView
        : 'dashboard';
  const navigateHistory = (type: 'undo' | 'redo') => {
    setFilterTarget(undefined);
    dispatch({ type });
  };
  const change = (update: (current: Workbook) => Workbook) => dispatch({ type: 'edit', update });
  const openSavedChart = async (id: number) => {
    setChartOpenError('');
    try {
      const { chart } = await queryClient.fetchQuery({
        queryKey: ['kpi-chart', id],
        queryFn: ({ signal }) => getKpiChart(id, signal),
      });
      const existing = workbook.sheets.find((item) => item.savedChartId === id);
      if (existing) {
        setChartSaveMessage('');
        setView(existing.id);
        return;
      }
      const sheetId = createId();
      const chartKind = chart.info?.chart_type ?? chart.info?.type;
      const mapped: Sheet = {
        ...blankSheet(sheetId, chart.title),
        savedChartId: id,
        widgetTitle: chart.title,
        description: chart.description ?? '',
        table: chart.table_name ?? '',
        dimension: chart.dimension ?? '',
        dimensionGranularity: chart.dimension_granularity ?? 'exact',
        measure: chart.measure ?? '',
        aggregation: chart.aggregation,
        filters: (chart.filters ?? []).filter((filter): filter is WorkbookFilter =>
          workbookFilterOperators.some((operator) => operator === filter.operator),
        ),
        chart:
          chartKind === 'line' || chartKind === 'pie' || chartKind === 'table' ? chartKind : 'bar',
        infoJson: JSON.stringify(chart.info ?? {}),
        xAxisTitle: chart.info?.x_label ?? '',
        yAxisTitle: chart.info?.y_label ?? '',
      };
      change((current) => ({ ...current, sheets: [...current.sheets, mapped] }));
      setChartSaveMessage('');
      setView(sheetId);
    } catch (error) {
      setChartOpenError(error instanceof Error ? error.message : t('catalogRetry'));
    }
  };
  useEffect(() => {
    // The URL is the source of truth when moving between saved dashboards.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reportDashboardId) setView(`saved-dashboard:${reportDashboardId}`);
  }, [reportDashboardId]);

  useEffect(() => {
    // Load the saved sheet whenever its URL parameter changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (reportSheetId) void openSavedChart(Number(reportSheetId));
    // openSavedChart reads the current workbook and query cache when a sheet URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reportSheetId]);

  const changeDashboard = (id: number, update: (current: Workbook) => Workbook) =>
    change((current) => {
      const key = String(id);
      const existing = current.dashboardDrafts[key] ?? {
        dashboard: [],
        dashboardCards: {},
        dashboardNotes: [],
        refreshSeconds: 0,
      };
      const next = update({ ...current, ...existing });
      return {
        ...current,
        dashboardDrafts: {
          ...current.dashboardDrafts,
          [key]: {
            dashboard: next.dashboard,
            dashboardCards: next.dashboardCards,
            dashboardNotes: next.dashboardNotes,
            refreshSeconds: next.refreshSeconds,
          },
        },
      };
    });
  const editSheet = (id: string, patch: Partial<Sheet>) =>
    change((current) => ({
      ...current,
      sheets: current.sheets.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  const updateSheetTable = (id: string, update: (sheet: Sheet) => Sheet) =>
    change((current) => {
      const active = current.sheets.find((item) => item.id === id);
      if (!active) return current;
      const updated = update(active);
      if (updated === active) return current;
      return {
        ...current,
        tables: current.tables.includes(updated.table)
          ? current.tables
          : [...current.tables, updated.table],
        sheets: current.sheets.map((item) => (item.id === id ? updated : item)),
      };
    });
  const assignColumn = (field: CatalogField, shelf: AxisShelf | 'filters') => {
    if (!sheet || !signedIn) return;
    const table = findTable(field.table);
    const column = table?.columns.find(({ name }) => name === field.column);
    if (!table || !column) return;
    if (shelf === 'filters') {
      setFilterTarget({ sheetId: sheet.id, field });
      return;
    }
    setFilterTarget(undefined);
    updateSheetTable(sheet.id, (active) => ({
      ...placeAxisField(active, table.name, column, shelf),
      semanticModelId: table.name.startsWith('semantic:') ? Number(table.name.slice(9)) : undefined,
    }));
  };
  const activeFilter = filterTarget?.sheetId === sheet?.id ? filterTarget : undefined;
  const targetField = activeFilter?.field;
  const targetColumn =
    signedIn && targetField
      ? findTable(targetField.table)?.columns.find(({ name }) => name === targetField.column)
      : undefined;
  const filterEditor =
    sheet && targetField
      ? {
          field: targetField,
          type: targetColumn?.type ?? '',
          condition: activeFilter?.condition,
          error: !targetColumn
            ? t('filterColumnUnavailable')
            : sheet.table && sheet.table !== targetField.table
              ? t('filterSameTable')
              : sheet.filters.length >= workbookFilterLimit && !activeFilter?.condition
                ? t('filterLimit')
                : undefined,
        }
      : undefined;
  const applyFilters = (incoming: WorkbookFilter[]) => {
    if (!sheet || !filterEditor || filterEditor.error) return;
    const {
      field: { table },
      condition,
    } = filterEditor;
    updateSheetTable(sheet.id, (active) => {
      if (active.table && active.table !== table) return active;
      if (condition && !active.filters.includes(condition)) return active;
      const replacedColumns = new Set(incoming.map(({ column }) => column));
      const filters = [
        ...active.filters.filter((item) => !replacedColumns.has(item.column)),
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
  const applyFilter = (filter: WorkbookFilter) => applyFilters([filter]);
  const applyFilterRange = (filters: WorkbookFilter[]) => applyFilters(filters);
  const persist = (value: Workbook) => {
    try {
      saveWorkbook(value);
      persistedWorkbook.current = value;
    } catch {
      // The workbook remains usable in memory when storage is unavailable.
    }
  };

  useEffect(() => {
    if (persistedWorkbook.current !== workbook) persist(workbook);
  }, [workbook]);

  const addSheet = () => {
    const id = createId();
    change((current) => {
      let number = 1;
      while (current.sheets.some(({ name }) => name === t('sheetNumber', { number }))) number++;
      return {
        ...current,
        sheets: [...current.sheets, blankSheet(id, t('sheetNumber', { number }))],
      };
    });
    setView(id);
  };
  const createdNewSheet = useRef(false);
  useEffect(() => {
    if (initialView === 'new-sheet' && !createdNewSheet.current) {
      createdNewSheet.current = true;
      addSheet();
    }
    // A new-sheet route creates one browser-local draft on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialView]);
  const handleShortcuts = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.code === 'KeyS') {
      event.preventDefault();
      persist(workbook);
      return;
    }
    if (
      event.target instanceof HTMLElement &&
      event.target.closest('input, textarea, select, [contenteditable="true"]')
    )
      return;
    if (event.code === 'KeyZ' || event.code === 'KeyY') {
      event.preventDefault();
      navigateHistory(event.shiftKey || event.code === 'KeyY' ? 'redo' : 'undo');
    }
  };
  return (
    <div
      className={
        sheet || savedDashboardId !== null || view === 'semantic' || view === 'source'
          ? 'nb-workbook nb-workbook-detail-view'
          : 'nb-workbook'
      }
      onKeyDown={handleShortcuts}
    >
      {(sheet || savedDashboardId !== null || view === 'semantic' || view === 'source') && (
        <div className="nb-workbook-backbar">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              if (routePath === '/datasource') {
                void navigate({ to: '/$locale', params: { locale } });
              } else if (routePath.startsWith('/datasource/')) {
                void navigate({ to: '/$locale/datasource', params: { locale } });
              } else {
                void navigate({ to: '/$locale/reports', params: { locale } });
              }
            }}
          >
            <ArrowLeft size={18} aria-hidden />
            {locale === 'fa' ? 'بازگشت' : 'Back'}
          </Button>
          {sheet && (
            <div className="nb-workbook-backbar-actions">
              {chartSaveMessage && (
                <span
                  role={saveChart.isError || removeChart.isError ? 'alert' : 'status'}
                  className="nb-workbook-save-message"
                >
                  {chartSaveMessage}
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                className="nb-sheet-delete-action"
                disabled={!sheet.savedChartId || saveChart.isPending || removeChart.isPending}
                title={sheet.savedChartId ? t('deleteSavedChart') : t('noSavedChart')}
                onClick={() => setConfirmChartDelete(true)}
              >
                <Trash2 size={16} aria-hidden />
                {t('deleteSavedChart')}
              </Button>
              <Button
                type="button"
                className="nb-sheet-save-action"
                disabled={
                  !canSaveChart ||
                  Boolean(sheet.savedChartId) ||
                  saveChart.isPending ||
                  removeChart.isPending
                }
                title={
                  sheet.savedChartId
                    ? t('chartAlreadySaved')
                    : canSaveChart
                      ? t('saveChartToServer')
                      : t('chartSaveIncomplete')
                }
                onClick={() => {
                  setChartSaveMessage('');
                  saveChart.mutate(sheet);
                }}
              >
                <Save size={16} aria-hidden />
                {t('saveChartToServer')}
              </Button>
            </div>
          )}
          {savedDashboard && (
            <div className="nb-workbook-backbar-actions">
              {dashboardSaveMessage && (
                <span role="status" className="nb-workbook-save-message">
                  {dashboardSaveMessage}
                </span>
              )}
              <Button
                type="button"
                variant={dashboardEditing ? 'default' : 'outline'}
                aria-pressed={dashboardEditing}
                onClick={() => setDashboardEditing((editing) => !editing)}
              >
                <Pencil size={16} aria-hidden />
                {t(dashboardEditing ? 'finishDashboardEditing' : 'editDashboard')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="nb-dashboard-refresh-action"
                onClick={() => {
                  void queryClient.invalidateQueries({ queryKey: ['workbook-result'] });
                  void queryClient.invalidateQueries({ queryKey: ['kpi-chart'] });
                  void queryClient.invalidateQueries({ queryKey: ['kpi-dashboards'] });
                }}
              >
                <RefreshCw size={16} aria-hidden />
                {t('refreshDashboard')}
              </Button>
              {dashboardEditing && (
                <Button
                  type="button"
                  className="nb-sheet-save-action"
                  onClick={() => {
                    try {
                      saveWorkbook(workbook);
                      persistedWorkbook.current = workbook;
                      setDashboardSaveMessage(
                        locale === 'fa'
                          ? 'چیدمان در این مرورگر ذخیره شد.'
                          : 'Layout saved in this browser.',
                      );
                    } catch {
                      setDashboardSaveMessage(
                        locale === 'fa'
                          ? 'ذخیره چیدمان در مرورگر انجام نشد.'
                          : 'Could not save the layout in this browser.',
                      );
                    }
                  }}
                >
                  <Save size={16} aria-hidden />
                  {locale === 'fa' ? 'ذخیره چیدمان' : 'Save layout'}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
      {savedDashboardId !== null && dashboards.isPending && (
        <p role="status" className="p-6">
          {t('loading')}
        </p>
      )}
      {savedDashboardId !== null && !dashboards.isPending && !savedDashboard && (
        <p role="alert" className="p-6">
          {t('dashboardUnavailable')}
        </p>
      )}
      {reportSheetId && chartOpenError && (
        <p role="alert" className="p-6">
          {chartOpenError}
        </p>
      )}
      {reportSheetId && !sheet && !chartOpenError && (
        <p role="status" className="p-6">
          {t('loading')}
        </p>
      )}
      <Dialog
        open={confirmChartDelete && Boolean(sheet?.savedChartId)}
        onClose={() => setConfirmChartDelete(false)}
      >
        <header>
          <DialogTitle>{t('deleteSavedChart')}</DialogTitle>
        </header>
        <p>{t('confirmDeleteSavedChart')}</p>
        <footer className="app-confirm-actions">
          <Button type="button" variant="outline" onClick={() => setConfirmChartDelete(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            disabled={removeChart.isPending}
            onClick={() => {
              if (!sheet?.savedChartId) return;
              setChartSaveMessage('');
              removeChart.mutate(
                { sheetId: sheet.id, chartId: sheet.savedChartId },
                { onSuccess: () => setConfirmChartDelete(false) },
              );
            }}
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
        {removeChart.isError && <p role="alert">{removeChart.error.message}</p>}
      </Dialog>
      <div className="nb-workbook-stage">
        {view === 'source' && (
          <WorkbookSource
            martId={martId}
            onSelectMart={(id) =>
              void navigate({
                to: '/$locale/datasource/mart/$martId',
                params: { locale, martId: id },
              })
            }
            onCreateNew={() =>
              void navigate({ to: '/$locale/datasource/mart', params: { locale } })
            }
          />
        )}
        {view === 'semantic' && (
          <WorkbookSemanticLayer
            modelId={semanticModelId}
            onSelectModel={(id) =>
              void navigate({
                to: '/$locale/datasource/semantic-layer/$semanticModelId',
                params: { locale, semanticModelId: String(id) },
              })
            }
            onCreateNew={() =>
              void navigate({ to: '/$locale/datasource/semantic-layer', params: { locale } })
            }
          />
        )}
        {view !== 'source' && view !== 'semantic' && sheet && (
          <div className="nb-workbook-body nb-workbook-sheet">
            <WorkbookTableCatalog onColumnPick={assignColumn} />
            <div className="nb-workbook-content">
              {(['columns', 'rows'] as const).map((shelf) => {
                const field = axisField(sheet, shelf);
                return (
                  <WorkbookAxisShelf
                    key={shelf}
                    shelf={shelf}
                    value={sheet[field]}
                    kind={field}
                    aggregation={sheet.aggregation}
                    onAssign={assignColumn}
                    onAggregationChange={(aggregation) =>
                      updateSheetTable(sheet.id, (active) =>
                        field === 'measure'
                          ? { ...active, aggregation }
                          : { ...active, aggregation: 'count', measure: '' },
                      )
                    }
                    onClear={() =>
                      editSheet(sheet.id, {
                        [field]: '',
                        ...(field === 'measure' ? { aggregation: 'count' } : {}),
                      })
                    }
                  />
                );
              })}
              <div className="nb-workbook-sheet-settings">
                <fieldset className="nb-workbook-chart-details">
                  <legend>{t('chartInformation')}</legend>
                  <label>
                    {t('chartName')}
                    <Input
                      value={sheet.widgetTitle || sheet.name}
                      maxLength={100}
                      dir="auto"
                      onChange={(event) =>
                        editSheet(sheet.id, {
                          name: event.target.value,
                          widgetTitle: event.target.value,
                        })
                      }
                    />
                  </label>
                  <label>
                    {t('chartDescription')}
                    <textarea
                      value={sheet.description}
                      maxLength={500}
                      rows={2}
                      dir="auto"
                      onChange={(event) => editSheet(sheet.id, { description: event.target.value })}
                    />
                  </label>
                </fieldset>
                <fieldset className="nb-workbook-appearance nb-workbook-chart-config">
                  <legend>{t('chartAppearance')}</legend>
                  <label>
                    {t('marks')}
                    <SelectField
                      value={sheet.chart}
                      onValueChange={(selectedValue) => {
                        const chart = chartTypes.find((item) => item === selectedValue);
                        if (chart) editSheet(sheet.id, { chart });
                      }}
                    >
                      {chartTypes.map((chart) => {
                        const Icon = chartIcons[chart];
                        const label = t(chart);
                        return (
                          <SelectOption key={chart} value={chart} textValue={label}>
                            <span className="inline-flex items-center gap-2">
                              <Icon className="size-4 shrink-0" aria-hidden />
                              {label}
                            </span>
                          </SelectOption>
                        );
                      })}
                    </SelectField>
                  </label>
                  {dimension && isDateColumn(dimension.type) && (
                    <label>
                      {t('dateGrouping')}
                      <SelectField
                        value={sheet.dimensionGranularity}
                        onValueChange={(value) => {
                          const dimensionGranularity = dimensionGranularities.find(
                            (item) => item === value,
                          );
                          if (dimensionGranularity) editSheet(sheet.id, { dimensionGranularity });
                        }}
                      >
                        <SelectOption value="day">{t('groupByDay')}</SelectOption>
                        <SelectOption value="exact">{t('groupByExactTime')}</SelectOption>
                      </SelectField>
                    </label>
                  )}
                  <label>
                    {t('color')}
                    <Input
                      type="color"
                      className="nb-workbook-color"
                      value={sheet.color}
                      onInput={(event) => {
                        const color = event.currentTarget.value;
                        if (sheet.color !== color) editSheet(sheet.id, { color });
                      }}
                    />
                  </label>
                  {sheet.chart !== 'pie' && sheet.chart !== 'table' && (
                    <>
                      <label>
                        {t('xAxisTitle')}
                        <Input
                          value={sheet.xAxisTitle}
                          onChange={(event) =>
                            editSheet(sheet.id, { xAxisTitle: event.currentTarget.value })
                          }
                        />
                      </label>
                      <label>
                        {t('yAxisTitle')}
                        <Input
                          value={sheet.yAxisTitle}
                          onChange={(event) =>
                            editSheet(sheet.id, { yAxisTitle: event.currentTarget.value })
                          }
                        />
                      </label>
                    </>
                  )}
                  <label>
                    {home('customInfoJson')}
                    <textarea
                      className="nb-workbook-info-json"
                      dir="ltr"
                      spellCheck={false}
                      value={sheet.infoJson ?? '{}'}
                      onChange={(event) =>
                        editSheet(sheet.id, { infoJson: event.currentTarget.value })
                      }
                      aria-invalid={parseChartInfo(sheet.infoJson ?? '{}') === null}
                    />
                    {parseChartInfo(sheet.infoJson ?? '{}') === null && (
                      <span role="alert">{home('customInfoJsonError')}</span>
                    )}
                  </label>
                  <IconTooltip label={t('moreChartSettings')}>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      className="nb-workbook-settings-trigger"
                      onClick={() => setSettingsOpen(true)}
                    >
                      <Settings2 size={14} aria-hidden />
                    </Button>
                  </IconTooltip>
                  <Dialog
                    open={settingsOpen}
                    onClose={() => setSettingsOpen(false)}
                    className="nb-workbook-settings-dialog"
                  >
                    <header>
                      <DialogTitle>{t('chartSettings')}</DialogTitle>
                    </header>
                    <div className="nb-workbook-advanced-settings">
                      {sheet.chart !== 'pie' && sheet.chart !== 'table' && (
                        <>
                          <label className="nb-workbook-setting-check">
                            <Checkbox
                              checked={sheet.showGrid}
                              onCheckedChange={(checked) =>
                                editSheet(sheet.id, { showGrid: checked === true })
                              }
                            />
                            <span>{t('showGrid')}</span>
                          </label>
                        </>
                      )}
                      <label className="nb-workbook-setting-check">
                        <Checkbox
                          checked={sheet.showLegend}
                          onCheckedChange={(checked) =>
                            editSheet(sheet.id, { showLegend: checked === true })
                          }
                        />
                        <span>{t('showLegend')}</span>
                      </label>
                      {sheet.chart !== 'table' && (
                        <label className="nb-workbook-setting-check">
                          <Checkbox
                            checked={sheet.showTooltip}
                            onCheckedChange={(checked) =>
                              editSheet(sheet.id, { showTooltip: checked === true })
                            }
                          />
                          <span>{t('showTooltip')}</span>
                        </label>
                      )}
                      {sheet.chart !== 'pie' && sheet.chart !== 'table' && (
                        <>
                          <label className="nb-workbook-setting-check">
                            <Checkbox
                              checked={sheet.showValues}
                              onCheckedChange={(checked) =>
                                editSheet(sheet.id, { showValues: checked === true })
                              }
                            />
                            <span>{t('showValues')}</span>
                          </label>
                          <label className="nb-workbook-setting-check">
                            <Checkbox
                              checked={sheet.showXAxis}
                              onCheckedChange={(checked) =>
                                editSheet(sheet.id, { showXAxis: checked === true })
                              }
                            />
                            <span>{t('showXAxis')}</span>
                          </label>
                          <label className="nb-workbook-setting-check">
                            <Checkbox
                              checked={sheet.showYAxis}
                              onCheckedChange={(checked) =>
                                editSheet(sheet.id, { showYAxis: checked === true })
                              }
                            />
                            <span>{t('showYAxis')}</span>
                          </label>
                        </>
                      )}
                      {['line', 'area'].includes(sheet.chart) && (
                        <label>
                          {t('lineTension')}
                          <Input
                            type="range"
                            min={0}
                            max={0.5}
                            step={0.05}
                            value={sheet.lineTension}
                            onChange={(event) =>
                              editSheet(sheet.id, {
                                lineTension: event.currentTarget.valueAsNumber,
                              })
                            }
                          />
                        </label>
                      )}
                      {['line', 'area', 'square', 'circle', 'shape'].includes(sheet.chart) && (
                        <label>
                          {t('pointRadius')}
                          <Input
                            type="number"
                            min={0}
                            max={12}
                            step={1}
                            value={sheet.pointRadius}
                            onChange={(event) => {
                              const pointRadius = event.currentTarget.valueAsNumber;
                              if (Number.isFinite(pointRadius)) {
                                editSheet(sheet.id, {
                                  pointRadius: Math.max(0, Math.min(12, pointRadius)),
                                });
                              }
                            }}
                          />
                        </label>
                      )}
                      {['line', 'area'].includes(sheet.chart) && (
                        <label>
                          {t('lineWidth')}
                          <Input
                            type="number"
                            min={1}
                            max={5}
                            step={0.5}
                            value={sheet.lineWidth}
                            onChange={(event) => {
                              const lineWidth = event.currentTarget.valueAsNumber;
                              if (Number.isFinite(lineWidth)) {
                                editSheet(sheet.id, {
                                  lineWidth: Math.max(1, Math.min(5, lineWidth)),
                                });
                              }
                            }}
                          />
                        </label>
                      )}
                      {['automatic', 'bar'].includes(sheet.chart) && (
                        <label>
                          {t('barRadius')}
                          <Input
                            type="number"
                            min={0}
                            max={20}
                            step={1}
                            value={sheet.barRadius}
                            onChange={(event) => {
                              const barRadius = event.currentTarget.valueAsNumber;
                              if (Number.isFinite(barRadius)) {
                                editSheet(sheet.id, {
                                  barRadius: Math.max(0, Math.min(20, barRadius)),
                                });
                              }
                            }}
                          />
                        </label>
                      )}
                    </div>
                  </Dialog>
                </fieldset>
                <WorkbookFilterShelf
                  key={sheet.id}
                  filters={sheet.filters}
                  editor={filterEditor}
                  onPick={(field) => assignColumn(field, 'filters')}
                  onConfigure={(condition) => {
                    setFilterTarget({
                      sheetId: sheet.id,
                      field: { table: sheet.table, column: condition.column },
                      condition,
                    });
                  }}
                  onApply={applyFilter}
                  onApplyRange={applyFilterRange}
                  onCancel={() => setFilterTarget(undefined)}
                  onRemove={(condition) => {
                    setFilterTarget(undefined);
                    editSheet(sheet.id, {
                      filters: sheet.filters.filter((item) => item !== condition),
                    });
                  }}
                />
              </div>
              <div className="nb-workbook-plot">
                <WorkbookResult key={sheet.id} sheet={sheet} />
              </div>
            </div>
          </div>
        )}
        {(view === 'dashboard' || view === 'reports') && (
          <DashboardOverview
            mode={view === 'reports' ? 'reports' : 'overview'}
            onOpen={(id) =>
              void navigate({
                to: '/$locale/reports/dashboard/$dashboardId',
                params: { locale, dashboardId: String(id) },
              })
            }
            onOpenChart={(id) =>
              void navigate({
                to: '/$locale/reports/sheet/$sheetId',
                params: { locale, sheetId: String(id) },
              })
            }
            chartOpenError={chartOpenError}
            onCreateSheet={() =>
              void navigate({ to: '/$locale/reports/sheet', params: { locale } })
            }
            onOpenSemanticLayer={() =>
              void navigate({ to: '/$locale/datasource/semantic-layer', params: { locale } })
            }
            onOpenMarts={() =>
              void navigate({ to: '/$locale/datasource/mart', params: { locale } })
            }
          />
        )}
        {savedDashboard && (
          <WorkbookDashboard
            key={savedDashboard.id}
            title={savedDashboard.title}
            workbook={activeDashboardWorkbook}
            serverControls={
              <>
                <SavedDashboardPanel
                  mode="controls"
                  editing={dashboardEditing}
                  onCreateSheet={() =>
                    void navigate({ to: '/$locale/reports/sheet', params: { locale } })
                  }
                  selectedId={savedDashboard.id}
                  layout={activeDashboardWorkbook}
                  change={(update) => changeDashboard(savedDashboard.id, update)}
                />
              </>
            }
            serverCharts={
              <SavedDashboardPanel
                mode="charts"
                editing={dashboardEditing}
                selectedId={savedDashboard.id}
                layout={activeDashboardWorkbook}
                change={(update) => changeDashboard(savedDashboard.id, update)}
              />
            }
            openSheet={setView}
            editing={dashboardEditing}
            addWidget={(id) =>
              changeDashboard(savedDashboard.id, (current) =>
                current.dashboard.includes(id)
                  ? current
                  : { ...current, dashboard: [...current.dashboard, id] },
              )
            }
            change={(update) => changeDashboard(savedDashboard.id, update)}
          />
        )}
      </div>
    </div>
  );
};
