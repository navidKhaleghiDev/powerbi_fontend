import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ChartNoAxesCombined, Save } from 'lucide-react';
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'use-intl';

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
  type AxisShelf,
  reduceWorkbook,
  workbookHistory,
  workbookFilterLimit,
  type Sheet,
  type Workbook,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { useWorkbookCatalog } from '@/features/dashboards/lib/use-workbook-catalog';
import { readWorkbook, saveWorkbook } from '@/features/dashboards/lib/workbook-storage';
import { DashboardOverview } from '@/features/dashboards/organisms/DashboardOverview';
import { SavedDashboardPanel } from '@/features/dashboards/organisms/SavedDashboardPanel';
import { WorkbookDashboard } from '@/features/dashboards/organisms/WorkbookDashboard';
import { WorkbookSemanticLayer } from '@/features/dashboards/organisms/WorkbookSemanticLayer';
import { WorkbookSource } from '@/features/dashboards/organisms/WorkbookSource';
import {
  createKpiChart,
  deleteKpiChart,
  getKpiChart,
  updateKpiChart,
  listKpiDashboards,
  type MartTableDetails,
} from '@/features/kpis/api/kpi-api';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { createId } from '@/shared/lib/create-id';
import { toast } from '@/shared/lib/toast';
import { Button } from '@/shared/ui/atoms/button/button';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';

export function LocalWorkbookPage({
  initialView = 'dashboard',
  reportsTab = 'dashboards',
  semanticModelId,
  martId,
}: {
  initialView?: string;
  reportsTab?: 'dashboards' | 'sheets';
  semanticModelId?: number;
  martId?: string;
}) {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const routePath = pathname.replace(/^\/(?:en|fa)(?=\/|$)/, '') || '/';
  const reportDashboardId = routePath.match(/^\/reports\/dashboard\/(\d+)\/?$/)?.[1];
  const reportSheetId = routePath.match(/^\/reports\/sheet\/(\d+)\/?$/)?.[1];
  const [history, dispatch] = useReducer(reduceWorkbook, null, () => {
    const defaults = defaultWorkbook(t('sheetNumber', { number: 1 }));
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
  const [dashboardEditing] = useState(false);
  const [chartOpenError, setChartOpenError] = useState('');
  const canSaveChart = isSheetReadyToSave(sheet);
  const saveChart = useMutation({
    mutationFn: async (sheet: Sheet) => {
      if (!canSaveChart) throw new Error(t('chartSaveIncomplete'));
      if (sheet.savedChartId)
        return updateKpiChart(sheet.savedChartId, toKpiChartUpdate(sheet, dimension?.type));
      const chart = toKpiChartCreate(sheet, dimension?.type);
      const id = /^semantic:(\d+)$/.exec(sheet.table)?.[1];
      return id ? createSemanticChart(Number(id), chart) : createKpiChart(chart);
    },
    onSuccess: (created, savedSheet) => {
      dispatch({ type: 'syncSavedChart', sheetId: savedSheet.id, chartId: created.id });
      setChartSaveMessage(t(savedSheet.savedChartId ? 'chartUpdated' : 'chartSaved'));
      toast.success(t(savedSheet.savedChartId ? 'chartUpdated' : 'chartSaved'));
      if (!savedSheet.savedChartId)
        void navigate({
          to: '/$locale/reports/sheet/$sheetId',
          params: { locale, sheetId: String(created.id) },
          replace: true,
        });
      void queryClient.invalidateQueries({ queryKey: ['kpi-charts'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-dashboards'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-chart', created.id] });
    },
    onError: (error) => {
      setChartSaveMessage(error.message);
      toast.error(error.message || t('chartSaveFailed'));
    },
  });
  const removeChart = useMutation({
    mutationFn: async ({ chartId }: { sheetId: string; chartId: number }) =>
      deleteKpiChart(chartId),
    onSuccess: (_, { sheetId }) => {
      dispatch({ type: 'syncSavedChart', sheetId });
      setChartSaveMessage(t('chartDeleted'));
      toast.success(t('chartDeleted'));
      void queryClient.invalidateQueries({ queryKey: ['kpi-charts'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
      void queryClient.invalidateQueries({ queryKey: ['kpi-dashboards'] });
    },
    onError: (error) => {
      setChartSaveMessage(error.message);
      toast.error(error.message || t('chartDeleteFailed'));
    },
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
      : reportDashboardId && !dashboards.isPending && !savedDashboard
        ? 'dashboard-not-found'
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
        staleTime: 0,
      });
      const existing = workbook.sheets.find((item) => item.savedChartId === id);
      if (existing) {
        const mapped = toChartSheet(chart, existing.id);
        change((current) => ({
          ...current,
          sheets: current.sheets.map((item) => (item.id === existing.id ? mapped : item)),
        }));
        setChartSaveMessage('');
        setView(existing.id);
        return;
      }
      const sheetId = createId();
      const mapped = toChartSheet(chart, sheetId);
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
          ? savedDashboardId !== null
            ? 'nb-workbook nb-workbook-detail-view nb-workbook-dashboard-detail'
            : 'nb-workbook nb-workbook-detail-view'
          : 'nb-workbook'
      }
      onKeyDown={handleShortcuts}
    >
      {!sheet && (savedDashboardId !== null || view === 'semantic' || view === 'source') && (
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
          {savedDashboard && (
            <div className="nb-workbook-dashboard-title">
              <span className="nb-workbook-dashboard-title-mark" aria-hidden="true">
                <ChartNoAxesCombined size={20} />
              </span>
              <div className="nb-workbook-dashboard-title-copy">
                <span className="nb-workbook-dashboard-eyebrow">
                  {locale === 'fa' ? 'داشبورد تحلیلی' : 'Analytics dashboard'}
                </span>
                <h1 dir="auto">{savedDashboard.title}</h1>
                {savedDashboard.description && <p dir="auto">{savedDashboard.description}</p>}
              </div>
            </div>
          )}
          {savedDashboard && (
            <div className="nb-workbook-backbar-actions">
              {dashboardSaveMessage && (
                <span role="status" className="nb-workbook-save-message">
                  {dashboardSaveMessage}
                </span>
              )}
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
        <div
          className="grid min-h-0 flex-1 content-center justify-items-center gap-3 p-[clamp(1.5rem,5vh,3rem)] text-center text-slate-500 [&_.app-empty-illustration]:w-[min(100%,15rem)] [&_p]:m-0"
          role="alert"
        >
          <EmptyStateIllustration />
          <p>{t('dashboardUnavailable')}</p>
        </div>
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
      {sheet ? (
        <ChartEditorPage
          sheet={sheet}
          dimensionType={dimension?.type}
          filterEditor={filterEditor}
          canSave={canSaveChart}
          saving={saveChart.isPending}
          deleting={removeChart.isPending}
          saveMessage={chartSaveMessage}
          saveMessageIsError={saveChart.isError || removeChart.isError}
          deleteError={removeChart.isError ? removeChart.error.message : undefined}
          onBack={() => void navigate({ to: '/$locale/reports', params: { locale } })}
          onSave={() => {
            setChartSaveMessage('');
            saveChart.mutate(sheet);
          }}
          onDelete={(onSuccess) => {
            if (!sheet.savedChartId) return;
            setChartSaveMessage('');
            removeChart.mutate({ sheetId: sheet.id, chartId: sheet.savedChartId }, { onSuccess });
          }}
          onAssignColumn={assignColumn}
          onAggregationChange={(field, aggregation) =>
            updateSheetTable(sheet.id, (active) =>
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
            editSheet(sheet.id, {
              [field]: '',
              ...(field === 'dimension'
                ? { additionalDimensions: [], dimensionGranularity: 'exact' as const }
                : {}),
              ...(field === 'measure'
                ? { aggregation: 'count', measureOperator: '', otherField: '' }
                : {}),
            })
          }
          onEdit={(patch) => editSheet(sheet.id, patch)}
          onConfigureFilter={(condition) => {
            setFilterTarget({
              sheetId: sheet.id,
              field: { table: sheet.table, column: condition.column },
              condition,
            });
          }}
          onApplyFilter={applyFilter}
          onApplyFilterRange={applyFilterRange}
          onCancelFilter={() => setFilterTarget(undefined)}
          onRemoveFilter={(condition) => {
            setFilterTarget(undefined);
            editSheet(sheet.id, {
              filters: sheet.filters.filter((item) => item !== condition),
            });
          }}
        />
      ) : view === 'dashboard-not-found' ? null : (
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
          {(view === 'dashboard' || view === 'reports') && (
            <DashboardOverview
              mode={view === 'reports' ? 'reports' : 'overview'}
              initialTab={reportsTab}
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
                  onCreateSheet={
                    dashboardEditing
                      ? () => void navigate({ to: '/$locale/reports/sheet', params: { locale } })
                      : undefined
                  }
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
      )}
    </div>
  );
}
