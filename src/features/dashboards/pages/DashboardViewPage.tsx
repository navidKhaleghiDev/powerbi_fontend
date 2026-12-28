import { useQueryClient } from '@tanstack/react-query';
import { useLocation, useNavigate } from '@tanstack/react-router';
import { useEffect, useReducer, useRef, useState, type KeyboardEvent } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { isSheetReadyToSave } from '@/features/charts/lib/chart-design';
import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { ChartEditorPage } from '@/features/charts/pages/ChartEditorPage';
import {
  savedWorkbookChartQuery,
  useDeleteWorkbookChart,
  useGetWorkbookDashboards,
  useGetWorkbookSemanticTables,
  useSaveWorkbookChart,
} from '@/features/dashboards/api/local-workbook-api';
import {
  type getSemanticModelTables,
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
import { WorkbookPageBackbar } from '@/features/dashboards/organisms/WorkbookPageBackbar';
import { WorkbookPageStage } from '@/features/dashboards/organisms/WorkbookPageStage';
import {
  KEY_SEMANTIC_MODEL_TABLES,
  KEY_WORKBOOK_MART_COLUMNS,
} from '@/features/kpis/api/query-keys';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { createId } from '@/shared/lib/create-id';
import { toast } from '@/shared/lib/toast';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';
import type { MartTableDetails } from '@/features/kpis/api/kpi-api';

interface Props {
  initialDashboardEditing?: boolean;
  initialView?: string;
  reportsTab?: 'dashboards' | 'sheets';
  semanticModelId?: number;
  martId?: string;
}

//TODO : refactor this component that we have in here that code split the thing that we need here should be better than this and make them
// and check them if they are not needed remove them this page is just for showing the dashboard and noting elese this page just show the list of the
// sheets in action and just have the button for the edit in the top of that and the fake downlad button and the edit button just redirect to the page createDashobrdPage with the excited if fix this for me

export function DashboardViewPage({
  initialDashboardEditing = false,
  initialView = 'dashboard',
  reportsTab = 'dashboards',
  semanticModelId,
  martId,
}: Props) {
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
  const { data: dashboardsData, isPending: dashboardsPending } = useGetWorkbookDashboards();
  const savedDashboardId = selectedView.startsWith('saved-dashboard:')
    ? Number(selectedView.slice(16))
    : null;
  const savedDashboard = dashboardsData?.find(({ id }) => id === savedDashboardId);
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
  const { data: semanticTablesData } = useGetWorkbookSemanticTables(semanticId, signedIn);
  const queryClient = useQueryClient();
  const [chartSaveMessage, setChartSaveMessage] = useState('');
  const [dashboardSaveMessage, setDashboardSaveMessage] = useState('');
  const [dashboardEditing] = useState(initialDashboardEditing);
  const [chartOpenError, setChartOpenError] = useState('');
  const canSaveChart = isSheetReadyToSave(sheet);
  const saveChart = useSaveWorkbookChart();
  const {
    isPending: removeChartPending,
    isError: removeChartError,
    error: removeChartErrorDetails,
    mutate: removeChart,
  } = useDeleteWorkbookChart();
  const findTable = (name: string) =>
    (name.startsWith('semantic:')
      ? (() => {
          const id = Number(name.slice(9));
          const tables =
            id === semanticId
              ? semanticTablesData
              : queryClient.getQueryData<Awaited<ReturnType<typeof getSemanticModelTables>>>([
                  ...KEY_SEMANTIC_MODEL_TABLES,
                  id,
                ]);
          return tables ? semanticCatalogTable(id, tables) : undefined;
        })()
      : catalog.data?.find(({ name: tableName }) => tableName === name)) ??
    queryClient.getQueryData<MartTableDetails>([...KEY_WORKBOOK_MART_COLUMNS, name]);
  const dimension = signedIn
    ? findTable(sheet?.table ?? '')?.columns.find(({ name }) => name === sheet?.dimension)
    : undefined;
  const view =
    reportSheetId && !sheet
      ? 'loading-sheet'
      : reportDashboardId && !dashboardsPending && !savedDashboard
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
      const { chart } = await queryClient.fetchQuery(savedWorkbookChartQuery(id));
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
      ...placeAxisField(active, table.name, column, shelf, field.granularity),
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
      className={[
        'nb-workbook flex h-full flex-col overflow-hidden bg-white [font-family:"Vazirmatn_Variable",Tahoma,sans-serif] text-[13px] leading-[1.35] text-[color:var(--nb-text)] [--nb-accent:#2647b1] [--nb-border:#d2dae4] [--nb-muted:#52627a] [--nb-text:#202d42] rtl:text-sm rtl:leading-[1.5]',
        (sheet || savedDashboardId !== null || view === 'semantic' || view === 'source') &&
          'nb-workbook-detail-view h-dvh!',
        savedDashboardId !== null && 'nb-workbook-dashboard-detail',
      ]
        .filter(Boolean)
        .join(' ')}
      onKeyDown={handleShortcuts}
    >
      {!sheet && (savedDashboardId !== null || view === 'semantic' || view === 'source') && (
        <WorkbookPageBackbar
          routePath={routePath}
          savedDashboard={savedDashboard}
          dashboardSaveMessage={dashboardSaveMessage}
          dashboardEditing={dashboardEditing}
          onSaveLayout={() => {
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
        />
      )}
      {savedDashboardId !== null && dashboardsPending && (
        <p role="status" className="p-6">
          {t('loading')}
        </p>
      )}
      {savedDashboardId !== null && !dashboardsPending && !savedDashboard && (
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
        <div className="p-6" aria-busy="true">
          <span className="sr-only">{t('loading')}</span>
          <LoadingSkeleton isPending count={3} />
        </div>
      )}
      {sheet ? (
        <ChartEditorPage
          sheet={sheet}
          dimensionType={dimension?.type}
          filterEditor={filterEditor}
          canSave={canSaveChart}
          saving={saveChart.isPending}
          deleting={removeChartPending}
          saveMessage={chartSaveMessage}
          saveMessageIsError={saveChart.isError || removeChartError}
          deleteError={removeChartError ? removeChartErrorDetails.message : undefined}
          onBack={() => void navigate({ to: '/$locale/reports/sheet', params: { locale } })}
          onSave={() => {
            setChartSaveMessage('');
            saveChart.mutate(
              {
                sheet,
                dimensionType: dimension?.type,
                dimensionTypes: Object.fromEntries(
                  [sheet.dimension, ...sheet.additionalDimensions.map(({ column }) => column)]
                    .filter(Boolean)
                    .map((column) => [
                      column,
                      findTable(sheet.table)?.columns.find((item) => item.name === column)?.type,
                    ]),
                ),
                incompleteMessage: t('chartSaveIncomplete'),
              },
              {
                onSuccess: (created) => {
                  dispatch({ type: 'syncSavedChart', sheetId: sheet.id, chartId: created.id });
                  const message = t(sheet.savedChartId ? 'chartUpdated' : 'chartSaved');
                  setChartSaveMessage(message);
                  toast.success(message);
                  if (!sheet.savedChartId)
                    void navigate({
                      to: '/$locale/reports/sheet/$sheetId',
                      params: { locale, sheetId: String(created.id) },
                      replace: true,
                    });
                },
                onError: (error) => {
                  setChartSaveMessage(error.message);
                  toast.error(error.message || t('chartSaveFailed'));
                },
              },
            );
          }}
          onDelete={(onSuccess) => {
            if (!sheet.savedChartId) return;
            setChartSaveMessage('');
            removeChart(
              { sheetId: sheet.id, chartId: sheet.savedChartId },
              {
                onSuccess: () => {
                  dispatch({ type: 'syncSavedChart', sheetId: sheet.id });
                  setChartSaveMessage(t('chartDeleted'));
                  toast.success(t('chartDeleted'));
                  onSuccess();
                },
                onError: (error) => {
                  setChartSaveMessage(error.message);
                  toast.error(error.message || t('chartDeleteFailed'));
                },
              },
            );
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
        <WorkbookPageStage
          view={view}
          reportsTab={reportsTab}
          martId={martId}
          semanticModelId={semanticModelId}
          chartOpenError={chartOpenError}
          savedDashboard={savedDashboard}
          activeDashboardWorkbook={activeDashboardWorkbook}
          dashboardEditing={dashboardEditing}
          changeDashboard={changeDashboard}
          openSheet={setView}
        />
      )}
    </div>
  );
}
