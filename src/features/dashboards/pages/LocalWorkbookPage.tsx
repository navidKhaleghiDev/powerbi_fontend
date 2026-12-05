import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  BarChart3,
  ChartArea,
  ChartLine,
  ChartPie,
  Circle,
  Clock3,
  Database,
  GitBranch,
  LayoutDashboard,
  LogOut,
  Play,
  Plus,
  Redo2,
  RefreshCw,
  Save,
  Workflow,
  Settings2,
  Shapes,
  Square,
  StickyNote,
  Table2,
  Trash2,
  Undo2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { clearAuthTokens } from '@/features/auth/api/auth-api';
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
  type Sheet,
  type Workbook,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { beginDrag, sheetType, type CatalogField } from '@/features/dashboards/lib/workbook-drag';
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
  listKpiDashboards,
  type KpiChartType,
  type MartTableDetails,
} from '@/features/kpis/api/kpi-api';
import { parseChartInfo } from '@/features/kpis/lib/chart-draft';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { createId } from '@/shared/lib/create-id';
import { Button } from '@/shared/ui/atoms/button/button';
import { Checkbox } from '@/shared/ui/atoms/checkbox/checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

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

export const LocalWorkbookPage = () => {
  const t = useTranslations('localWorkbook');
  const home = useTranslations('dashboardHome');
  const kpis = useTranslations('kpis');
  const locale = useLocale();
  const navigate = useNavigate();
  const [history, dispatch] = useReducer(reduceWorkbook, null, () => {
    const defaults = defaultWorkbook(t('workbook'), t('sheetNumber', { number: 1 }));
    const saved = readWorkbook();
    return workbookHistory(
      saved ? { ...saved, sheets: saved.sheets.length ? saved.sheets : defaults.sheets } : defaults,
    );
  });
  const workbook = history.current;
  const persistedWorkbook = useRef(workbook);
  const [selectedView, setView] = useState('dashboard');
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
  const [sheetToClose, setSheetToClose] = useState<string | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [filterTarget, setFilterTarget] = useState<{
    sheetId: string;
    field: CatalogField;
    condition?: WorkbookFilter;
  }>();
  const sheet = workbook.sheets.find(({ id }) => id === selectedView);
  const closingSheet = workbook.sheets.find(({ id }) => id === sheetToClose);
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
        ...(sheet.dimension ? { dimension_granularity: sheet.dimensionGranularity } : {}),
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
    selectedView === 'source' || selectedView === 'semantic' || sheet || savedDashboard
      ? selectedView
      : 'dashboard';
  const navigateHistory = (type: 'undo' | 'redo') => {
    setFilterTarget(undefined);
    dispatch({ type });
  };
  const change = (update: (current: Workbook) => Workbook) => dispatch({ type: 'edit', update });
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
  const closeSheet = (id: string) => {
    const index = workbook.sheets.findIndex((item) => item.id === id);
    if (index < 0) return;
    if (selectedView === id) {
      setView(workbook.sheets[index + 1]?.id ?? workbook.sheets[index - 1]?.id ?? 'dashboard');
    }
    if (filterTarget?.sheetId === id) setFilterTarget(undefined);
    change((current) => ({
      ...current,
      sheets: current.sheets.filter((item) => item.id !== id),
      dashboard: current.dashboard.filter((sheetId) => sheetId !== id),
      dashboardDrafts: Object.fromEntries(
        Object.entries(current.dashboardDrafts).map(([key, value]) => [
          key,
          { ...value, dashboard: value.dashboard.filter((sheetId) => sheetId !== id) },
        ]),
      ),
    }));
  };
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
    <div className="nb-workbook" onKeyDown={handleShortcuts}>
      <header className="nb-workbook-chrome">
        <div className="nb-workbook-header">
          <strong className="nb-workbook-brand" dir="ltr">
            NETBI
          </strong>
          <IconTooltip label={t('logout')}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="nb-workbook-logout"
              aria-label={t('logout')}
              onClick={() => setLogoutOpen(true)}
            >
              <LogOut size={17} aria-hidden />
            </Button>
          </IconTooltip>
        </div>
        <div className="nb-workbook-toolbar" role="group" aria-label={t('toolbar')}>
          <div className="nb-workbook-tool-group nb-workbook-nav-group">
            <IconTooltip label={t('workspace')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('workspace')}
                aria-pressed={view === 'dashboard'}
                onClick={() => setView('dashboard')}
              >
                <LayoutDashboard size={16} aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={t('model')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t('model')}
                aria-pressed={view === 'source'}
                onClick={() => setView('source')}
              >
                <Database size={16} aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={locale === 'fa' ? 'لایه معنایی' : 'Semantic Layer'}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={locale === 'fa' ? 'لایه معنایی' : 'Semantic Layer'}
                aria-pressed={view === 'semantic'}
                onClick={() => setView('semantic')}
              >
                <GitBranch size={16} aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={home('createDataFlow')}>
              <Link
                className="nb-workbook-toolbar-link"
                to="/$locale/data-flows/new"
                params={{ locale }}
                aria-label={home('createDataFlow')}
              >
                <Workflow size={16} aria-hidden />
              </Link>
            </IconTooltip>
            <IconTooltip label={home('createChart')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={home('createChart')}
                onClick={addSheet}
              >
                <BarChart3 size={16} aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={kpis('savedDashboards')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={kpis('savedDashboards')}
                onClick={() => setView('dashboard')}
              >
                <LayoutDashboard size={16} aria-hidden />
              </Button>
            </IconTooltip>
          </div>
          <div className="nb-workbook-tool-group">
            <IconTooltip label={t('undo')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-keyshortcuts="Control+Z Meta+Z"
                disabled={!history.past.length}
                onClick={() => navigateHistory('undo')}
              >
                <Undo2 size={15} aria-hidden />
              </Button>
            </IconTooltip>
            <IconTooltip label={t('redo')}>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
                disabled={!history.future.length}
                onClick={() => navigateHistory('redo')}
              >
                <Redo2 size={15} aria-hidden />
              </Button>
            </IconTooltip>
          </div>
          {savedDashboard && (
            <div
              className="nb-workbook-tool-group nb-workbook-dashboard-toolbar"
              role="group"
              aria-label={t('dashboardActions')}
            >
              <IconTooltip label={t('addNote')}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() =>
                    changeDashboard(savedDashboard.id, (current) => ({
                      ...current,
                      dashboardNotes: [
                        ...current.dashboardNotes,
                        { id: createId(), title: t('newNote'), text: '' },
                      ],
                    }))
                  }
                >
                  <StickyNote size={16} aria-hidden />
                </Button>
              </IconTooltip>
              <IconTooltip label={t('refreshDashboard')}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => {
                    void queryClient.invalidateQueries({ queryKey: ['workbook-result'] });
                    void queryClient.invalidateQueries({ queryKey: ['kpi-chart'] });
                  }}
                >
                  <RefreshCw size={16} aria-hidden />
                </Button>
              </IconTooltip>
              <IconTooltip
                label={`${t('autoRefresh')}: ${activeDashboardWorkbook.refreshSeconds ? `${activeDashboardWorkbook.refreshSeconds}s` : t('refreshOff')}`}
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  data-active={activeDashboardWorkbook.refreshSeconds > 0 || undefined}
                  onClick={() =>
                    changeDashboard(savedDashboard.id, (current) => {
                      const intervals = [0, 30, 60, 300];
                      return {
                        ...current,
                        refreshSeconds:
                          intervals[
                            (intervals.indexOf(current.refreshSeconds) + 1) % intervals.length
                          ],
                      };
                    })
                  }
                >
                  <Clock3 size={16} aria-hidden />
                </Button>
              </IconTooltip>
            </div>
          )}
          {sheet && (
            <div className="nb-workbook-tool-group nb-workbook-save-group">
              <IconTooltip
                label={
                  sheet.savedChartId
                    ? t('chartAlreadySaved')
                    : canSaveChart
                      ? t('saveChartToServer')
                      : t('chartSaveIncomplete')
                }
              >
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('saveChartToServer')}
                  disabled={
                    !canSaveChart ||
                    Boolean(sheet.savedChartId) ||
                    saveChart.isPending ||
                    removeChart.isPending
                  }
                  onClick={() => {
                    setChartSaveMessage('');
                    saveChart.mutate(sheet);
                  }}
                >
                  <Save size={16} aria-hidden />
                </Button>
              </IconTooltip>
              <IconTooltip label={sheet.savedChartId ? t('deleteSavedChart') : t('noSavedChart')}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('deleteSavedChart')}
                  disabled={!sheet.savedChartId || saveChart.isPending || removeChart.isPending}
                  onClick={() => {
                    if (
                      !sheet.savedChartId ||
                      !confirmDestructiveAction(t('confirmDeleteSavedChart'))
                    )
                      return;
                    setChartSaveMessage('');
                    removeChart.mutate({ sheetId: sheet.id, chartId: sheet.savedChartId });
                  }}
                >
                  <Trash2 size={16} aria-hidden />
                </Button>
              </IconTooltip>
              {chartSaveMessage && (
                <span
                  role={saveChart.isError || removeChart.isError ? 'alert' : 'status'}
                  className="nb-workbook-save-message"
                >
                  {chartSaveMessage}
                </span>
              )}
            </div>
          )}
        </div>
      </header>
      <div className="nb-workbook-stage">
        {view === 'source' && <WorkbookSource />}
        {view === 'semantic' && <WorkbookSemanticLayer />}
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
        {view === 'dashboard' && (
          <DashboardOverview onOpen={(id) => setView(`saved-dashboard:${id}`)} />
        )}
        {savedDashboard && (
          <WorkbookDashboard
            key={savedDashboard.id}
            title={savedDashboard.title}
            workbook={activeDashboardWorkbook}
            serverControls={
              <SavedDashboardPanel
                mode="controls"
                selectedId={savedDashboard.id}
                layout={activeDashboardWorkbook}
                change={(update) => changeDashboard(savedDashboard.id, update)}
              />
            }
            serverCharts={
              <SavedDashboardPanel
                mode="charts"
                selectedId={savedDashboard.id}
                layout={activeDashboardWorkbook}
                change={(update) => changeDashboard(savedDashboard.id, update)}
              />
            }
            openSheet={setView}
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
        <nav className="nb-workbook-tabs" aria-label={t('workbook')}>
          <Button
            variant="ghost"
            size="auto"
            type="button"
            aria-pressed={view === 'source'}
            onClick={() => setView('source')}
          >
            <Database size={16} aria-hidden />
            {locale === 'fa' ? 'مارت‌ها' : 'Marts'}
          </Button>
          <Button
            variant="ghost"
            size="auto"
            type="button"
            aria-pressed={view === 'semantic'}
            onClick={() => setView('semantic')}
          >
            <Workflow size={16} aria-hidden />
            {locale === 'fa' ? 'لایه معنایی' : 'Semantic Layer'}
          </Button>
          {workbook.sheets.map((item) => (
            <div className="nb-workbook-sheet-tab" data-active={view === item.id} key={item.id}>
              <Button
                variant="ghost"
                size="auto"
                type="button"
                aria-pressed={view === item.id}
                draggable
                onDragStart={(event) => beginDrag(event, sheetType, item.id)}
                onClick={() => setView(item.id)}
              >
                <BarChart3 size={16} aria-hidden />
                {item.name || t('untitled')}
              </Button>
              <Button
                variant="ghost"
                size="icon-xs"
                type="button"
                className="nb-workbook-sheet-close"
                aria-label={t('closeSheet', { name: item.name || t('untitled') })}
                title={t('closeSheet', { name: item.name || t('untitled') })}
                onClick={() => setSheetToClose(item.id)}
              >
                <X size={13} aria-hidden />
              </Button>
            </div>
          ))}
          <Button
            variant="ghost"
            size="auto"
            type="button"
            aria-pressed={view === 'dashboard'}
            onClick={() => setView('dashboard')}
          >
            <LayoutDashboard size={16} aria-hidden />
            {t('workspace')}
          </Button>
          {dashboards.data?.map((item) => (
            <Button
              key={item.id}
              variant="ghost"
              size="auto"
              type="button"
              aria-pressed={view === `saved-dashboard:${item.id}`}
              onClick={() => setView(`saved-dashboard:${item.id}`)}
            >
              <LayoutDashboard size={16} aria-hidden />
              {item.title}
            </Button>
          ))}
          <Button variant="ghost" size="auto" type="button" onClick={addSheet}>
            <Plus size={16} aria-hidden />
            {t('newSheet')}
          </Button>
        </nav>
        <Dialog open={Boolean(closingSheet)} onClose={() => setSheetToClose(null)}>
          <header>
            <DialogTitle>{t('closeSheetTitle')}</DialogTitle>
          </header>
          <p>{t('closeSheetWarning', { name: closingSheet?.name || t('untitled') })}</p>
          <footer>
            <Button type="button" variant="outline" onClick={() => setSheetToClose(null)}>
              {t('cancelCloseSheet')}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (sheetToClose) closeSheet(sheetToClose);
                setSheetToClose(null);
              }}
            >
              {t('confirmCloseSheet')}
            </Button>
          </footer>
        </Dialog>
        <Dialog open={logoutOpen} onClose={() => setLogoutOpen(false)}>
          <header>
            <DialogTitle>{t('logoutTitle')}</DialogTitle>
          </header>
          <p>{t('logoutWarning')}</p>
          <footer>
            <Button type="button" variant="outline" onClick={() => setLogoutOpen(false)}>
              {t('cancelLogout')}
            </Button>
            <Button
              type="button"
              onClick={() => {
                setLogoutOpen(false);
                clearAuthTokens();
                queryClient.clear();
                void navigate({ to: '/$locale/login', params: { locale }, replace: true });
              }}
            >
              {t('confirmLogout')}
            </Button>
          </footer>
        </Dialog>
      </div>
    </div>
  );
};
