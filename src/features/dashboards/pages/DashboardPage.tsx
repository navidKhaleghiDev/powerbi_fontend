import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, RefreshCw, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import {
  readSampleDashboard,
  sampleAnalyticsMetadata,
  saveSampleDashboard,
} from '@/features/dashboards/lib/dashboard-demo';
import { toDashboardWidget } from '@/features/dashboards/lib/server-sheets';
import {
  createWidgetFormSchema,
  type WidgetFormValues,
} from '@/features/dashboards/lib/widget-form-schema';
import { WidgetEditorActions } from '@/features/dashboards/molecules/WidgetEditorActions';
import { AnalyticsWidgetCard } from '@/features/dashboards/organisms/AnalyticsWidgetCard';
import { KpiWidgetEditor } from '@/features/dashboards/organisms/KpiWidgetEditor';
import {
  defaultAnalyticsFilters,
  metricId,
  resolveMetric,
  type AnalyticsFilters,
  type AnalyticsMetadata,
} from '@/features/datasets/api/analytics';
import {
  createKpiSheet,
  deleteKpiChart,
  deleteKpiDashboard,
  deleteKpiSheetWidget,
  listKpiSheets,
  type KpiChartFilterSelection,
  type KpiSheet,
} from '@/features/kpis/api/kpi-api';
import { DashboardChartManager } from '@/features/kpis/organisms/DashboardChartManager';
import { EmptyStateIllustration } from '@/shared/components/atoms/EmptyStateIllustration';
import { AppDialog } from '@/shared/components/molecules/app-dialog';
import { IconTooltip } from '@/shared/components/molecules/icon-tooltip';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { createId } from '@/shared/lib/create-id';
import { Button, buttonVariants } from '@/shared/ui/atoms/button/button';
import { ControlledCheckbox } from '@/shared/ui/atoms/checkbox/controlled-checkbox';
import { Input } from '@/shared/ui/atoms/input/input';
import { ControlledSelect } from '@/shared/ui/atoms/select/controlled-select';
import { SelectOption, SelectOptionGroup } from '@/shared/ui/atoms/select/select';
import { Textarea } from '@/shared/ui/atoms/textarea/textarea';
import { Typography } from '@/shared/ui/atoms/typography/typography';
import { DialogTitle } from '@/shared/ui/molecules/dialog/dialog';
import { DialogAction } from '@/shared/ui/molecules/dialog/dialog-action';

import type {
  DashboardSheet,
  DashboardWidget,
  WidgetVisual,
} from '@/features/dashboards/lib/dashboard';

const visuals: WidgetVisual[] = [
  'card',
  'bar',
  'horizontalBar',
  'line',
  'pie',
  'radar',
  'heatmap',
  'table',
];

export const DashboardPage = () => {
  const t = useTranslations('analytics');
  const metadata = useQuery({
    queryKey: ['analytics-metadata'],
    queryFn: () => Promise.resolve(sampleAnalyticsMetadata),
    retry: false,
  });
  const dashboard = useQuery({
    queryKey: ['kpi-sheets'],
    queryFn: ({ signal }) => listKpiSheets(signal),
    retry: false,
  });
  if (metadata.isError || (dashboard.isError && !dashboard.data))
    return (
      <section className="analytics-loading" role="alert">
        <Typography as="h1" variant={null}>
          {t('titleDashboard')}
        </Typography>
        <p>{metadata.error?.message ?? dashboard.error?.message}</p>
        <Button
          onClick={() => {
            void metadata.refetch();
            void dashboard.refetch();
          }}
        >
          {t('retry')}
        </Button>
      </section>
    );
  if (!metadata.data || !dashboard.data)
    return (
      <section className="analytics-loading" role="status">
        {t('loading')}
      </section>
    );
  return (
    <LiveDashboard
      metadata={metadata.data}
      serverSheets={dashboard.data}
      refreshing={dashboard.isFetching}
      refreshError={dashboard.error?.message}
    />
  );
};

const LiveDashboard = ({
  metadata,
  serverSheets,
  refreshing,
  refreshError,
}: {
  metadata: AnalyticsMetadata;
  serverSheets: KpiSheet[];
  refreshing: boolean;
  refreshError?: string;
}) => {
  const t = useTranslations('analytics');
  const d = useTranslations('dashboard');
  const m = useTranslations('chartManagement');
  const locale = useLocale();
  const queryClient = useQueryClient();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  );
  const [saved] = useState(readSampleDashboard);
  const [widgetDrafts, setWidgetDrafts] = useState<Record<string, DashboardWidget[]>>(() =>
    Object.fromEntries(
      saved.sheets
        .filter((sheet) => sheet.serverId !== undefined)
        .map((sheet) => [`server-sheet-${sheet.serverId}`, sheet.widgets]),
    ),
  );
  const sheets: DashboardSheet[] = serverSheets.map((sheet) => ({
    id: `server-sheet-${sheet.id}`,
    serverId: sheet.id,
    name: sheet.title,
    description: sheet.description ?? '',
    widgets:
      widgetDrafts[`server-sheet-${sheet.id}`] ?? (sheet.widgets ?? []).map(toDashboardWidget),
  }));
  const [sheetDialogOpen, setSheetDialogOpen] = useState(false);
  const [chartActionError, setChartActionError] = useState('');
  const [filterSelections, setFilterSelections] = useState<KpiChartFilterSelection[]>([]);
  const [sheetTitle, setSheetTitle] = useState('');
  const [sheetDescription, setSheetDescription] = useState('');
  const createSheet = useMutation({
    mutationFn: createKpiSheet,
    retry: false,
    onSuccess: (created) => {
      queryClient.setQueryData<KpiSheet[]>(['kpi-sheets'], (current = []) => [
        ...current.filter((sheet) => sheet.id !== created.id),
        created,
      ]);
      setActive(`server-sheet-${created.id}`);
      setSheetDialogOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
  });
  const deleteSheet = useMutation({
    mutationFn: deleteKpiDashboard,
    onSuccess: (_result, id) => {
      setWidgetDrafts((items) => {
        const next = { ...items };
        delete next[`server-sheet-${id}`];
        return next;
      });
      void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
    },
  });
  const [activeId, setActive] = useState(sheets[0]?.id ?? '');
  const active = sheets.some((sheet) => sheet.id === activeId) ? activeId : (sheets[0]?.id ?? '');
  const [revision, setRevision] = useState(saved.revision);
  const [savedContent, setSavedContent] = useState(JSON.stringify(widgetDrafts));
  const [appliedFilters] = useState<AnalyticsFilters>(defaultAnalyticsFilters);
  const [editing, setEditing] = useState<DashboardWidget | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const editWidget = (widget: DashboardWidget) => {
    setEditing(widget);
    setEditorOpen(true);
  };
  const widgets = sheets.find((sheet) => sheet.id === active)?.widgets ?? [];
  const editingExistingWidget = editing
    ? widgets.some((widget) => widget.id === editing.id)
    : false;
  const updateWidgets = (transform: (current: DashboardWidget[]) => DashboardWidget[]) =>
    setWidgetDrafts((items) =>
      active
        ? {
            ...items,
            [active]: transform(items[active] ?? widgets),
          }
        : items,
    );
  const refreshServerCharts = (action: 'attach' | 'filter' = 'attach') => {
    if (action === 'attach')
      setWidgetDrafts((items) => {
        const next = { ...items };
        delete next[active];
        return next;
      });
    void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
    void queryClient.invalidateQueries({ queryKey: ['kpi-charts'] });
    void queryClient.invalidateQueries({ queryKey: ['kpi-chart'] });
  };
  const save = useMutation({
    mutationFn: () => Promise.resolve(saveSampleDashboard(sheets, revision)),
    onSuccess: (value) => {
      setRevision(value.revision);
      setSavedContent(JSON.stringify(widgetDrafts));
    },
  });
  const dirty = JSON.stringify(widgetDrafts) !== savedContent;
  const newWidget = () =>
    editWidget({ id: createId(), title: '', visual: 'card', size: 'small', query: null });
  const openSheetDialog = () => {
    setSheetTitle(`${t('defaultSheet')} ${sheets.length + 1}`);
    setSheetDescription('');
    createSheet.reset();
    setSheetDialogOpen(true);
  };
  return (
    <section className="bi-dashboard">
      <nav className="bi-toolbar" aria-label={t('titleDashboard')}>
        <div className="bi-toolbar-title">
          <strong>{t('titleDashboard')}</strong>
        </div>
        <div className="bi-toolbar-actions">
          <IconTooltip label={t('addWidget')}>
            <DialogAction variant="outline" size="icon" onOpen={newWidget} disabled={!active}>
              <Plus aria-hidden="true" />
            </DialogAction>
          </IconTooltip>
          <IconTooltip label={t('refresh')}>
            <Button
              variant="outline"
              size="icon"
              disabled={refreshing}
              onClick={() => {
                void queryClient.invalidateQueries({ queryKey: ['dashboard-widget'] });
                void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
              }}
            >
              <RefreshCw aria-hidden="true" />
            </Button>
          </IconTooltip>
          <IconTooltip label={t(save.isPending ? 'saving' : 'saveLocalWidgets')}>
            <Button size="icon" disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
              <Save aria-hidden="true" />
            </Button>
          </IconTooltip>
        </div>
      </nav>
      {refreshError && (
        <p className="analytics-alert" role="alert">
          {refreshError}
        </p>
      )}
      {save.isError && (
        <p className="analytics-alert" role="alert">
          {save.error.message}{' '}
          <Button variant="outline" onClick={() => window.location.reload()}>
            {t('reload')}
          </Button>
        </p>
      )}
      {deleteSheet.isError && (
        <p className="analytics-alert" role="alert">
          {deleteSheet.error.message}
        </p>
      )}
      {chartActionError && (
        <p className="analytics-alert" role="alert">
          {chartActionError}
        </p>
      )}
      <div className="bi-board-layout">
        <div className="bi-canvas-area">
          {Boolean(sheets.find((sheet) => sheet.id === active)?.serverId) && (
            <DashboardChartManager
              dashboardId={sheets.find((sheet) => sheet.id === active)?.serverId ?? 0}
              charts={
                serverSheets.find((sheet) => `server-sheet-${sheet.id}` === active)?.widgets ?? []
              }
              onChanged={refreshServerCharts}
            />
          )}
          {!sheets.length ? (
            <div className="bi-empty-board">
              <EmptyStateIllustration />
              <Typography as="h2" variant={null}>
                {t('noSheets')}
              </Typography>
              <p>{t('noSheetsHelp')}</p>
              <Button onClick={openSheetDialog}>{d('createSheet')}</Button>
            </div>
          ) : !metadata.datasets.length ? (
            <div className="bi-empty-board">
              <EmptyStateIllustration />
              <Typography as="h2" variant={null}>
                {t('noDatasets')}
              </Typography>
              <p>{t(metadata.can_manage ? 'noDatasetsAdmin' : 'noDatasetsUser')}</p>
              {metadata.can_manage && (
                <Link to="/$locale/datasets" params={{ locale }} className={buttonVariants()}>
                  {t('manageDatasets')}
                </Link>
              )}
            </div>
          ) : !widgets.length ? (
            <div className="bi-empty-board">
              <EmptyStateIllustration />
              <Typography as="h2" variant={null}>
                {t('noWidgets')}
              </Typography>
              <DialogAction onOpen={newWidget}>{t('addWidget')}</DialogAction>
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={({ active: dragged, over }) => {
                if (!over || dragged.id === over.id) return;
                updateWidgets((items) => {
                  const next = [...items];
                  const from = next.findIndex((item) => item.id === dragged.id);
                  const to = next.findIndex((item) => item.id === over.id);
                  if (from < 0 || to < 0) return items;
                  const moved = next.splice(from, 1)[0];
                  if (moved) next.splice(to, 0, moved);
                  return next;
                });
              }}
            >
              <div className="bi-widget-grid">
                {widgets.map((widget) => (
                  <AnalyticsWidgetCard
                    key={widget.id}
                    widget={widget}
                    datasets={metadata.datasets}
                    filters={appliedFilters}
                    chartFilters={
                      serverSheets
                        .find((sheet) => `server-sheet-${sheet.id}` === active)
                        ?.widgets?.find((chart) => chart.id === widget.savedWidgetId)
                        ?.chart_filters ?? []
                    }
                    sharedSelections={filterSelections}
                    onSharedSelectionsChange={setFilterSelections}
                    onDuplicate={() =>
                      updateWidgets((items) => [
                        ...items,
                        { ...widget, id: createId(), savedWidgetId: undefined },
                      ])
                    }
                    onEdit={() => editWidget(widget)}
                    onRemove={async () => {
                      if (!confirmDestructiveAction(m('confirmRemove'))) return;
                      setChartActionError('');
                      if (widget.savedWidgetId) {
                        try {
                          await deleteKpiSheetWidget(
                            sheets.find((sheet) => sheet.id === active)?.serverId ?? 0,
                            widget.savedWidgetId,
                          );
                          refreshServerCharts();
                          return;
                        } catch (error) {
                          setChartActionError(
                            error instanceof Error ? error.message : t('unavailable'),
                          );
                          return;
                        }
                      }
                      updateWidgets((items) => items.filter((item) => item.id !== widget.id));
                    }}
                    onDelete={async () => {
                      if (
                        !widget.savedWidgetId ||
                        !confirmDestructiveAction(m('confirmDeleteChart'))
                      )
                        return;
                      setChartActionError('');
                      try {
                        await deleteKpiChart(widget.savedWidgetId);
                        refreshServerCharts();
                      } catch (error) {
                        setChartActionError(
                          error instanceof Error ? error.message : t('unavailable'),
                        );
                      }
                    }}
                  />
                ))}
              </div>
            </DndContext>
          )}
          <footer className="bi-canvas-footer">
            <div className="bi-sheet-tabs" role="tablist" aria-label={t('sheets')}>
              {sheets.map((sheet) => (
                <div key={sheet.id} className="flex items-center">
                  <IconTooltip label={sheet.description || sheet.name}>
                    <Button
                      variant="ghost"
                      role="tab"
                      aria-label={sheet.name}
                      aria-description={sheet.description || undefined}
                      aria-selected={active === sheet.id}
                      onClick={() => setActive(sheet.id)}
                    >
                      {sheet.name}
                    </Button>
                  </IconTooltip>
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`${m('deleteDashboard')}: ${sheet.name}`}
                    disabled={deleteSheet.isPending}
                    onClick={() => {
                      if (sheet.serverId && confirmDestructiveAction(m('confirmDeleteDashboard')))
                        deleteSheet.mutate(sheet.serverId);
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
            <IconTooltip label={t('addSheet')}>
              <Button
                variant="ghost"
                size="icon"
                onClick={openSheetDialog}
                disabled={sheets.length >= 20 || createSheet.isPending}
              >
                <Plus aria-hidden="true" />
              </Button>
            </IconTooltip>
            <small>{t(dirty ? 'unsavedLocalWidgets' : 'localWidgets')}</small>
          </footer>
        </div>
      </div>
      <AppDialog
        open={sheetDialogOpen}
        className="bi-edit-dialog"
        onClose={() => {
          if (!createSheet.isPending) setSheetDialogOpen(false);
        }}
      >
        <header>
          <DialogTitle>{d('createSheet')}</DialogTitle>
        </header>
        <form
          className="analytics-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!sheetTitle.trim() || createSheet.isPending) return;
            createSheet.mutate({ title: sheetTitle.trim(), description: sheetDescription.trim() });
          }}
          aria-busy={createSheet.isPending}
        >
          <Input
            label={d('sheetName')}
            value={sheetTitle}
            maxLength={100}
            required
            disabled={createSheet.isPending}
            onChange={(event) => setSheetTitle(event.target.value)}
          />
          <label>
            {d('sheetDescription')}
            <Textarea
              value={sheetDescription}
              disabled={createSheet.isPending}
              onChange={(event) => setSheetDescription(event.target.value)}
            />
          </label>
          {createSheet.isError && <p role="alert">{createSheet.error.message}</p>}
          <div className="app-dialog-actions flex-wrap">
            <Button
              type="button"
              variant="outline"
              disabled={createSheet.isPending}
              onClick={() => setSheetDialogOpen(false)}
            >
              {d('cancelSheet')}
            </Button>
            <Button type="submit" disabled={!sheetTitle.trim() || createSheet.isPending}>
              {createSheet.isPending ? t('loading') : d('createSheet')}
            </Button>
          </div>
        </form>
      </AppDialog>
      <AppDialog
        open={editorOpen}
        className="bi-edit-dialog bi-widget-modal"
        onClose={() => setEditorOpen(false)}
        onAfterClose={() => setEditing(null)}
      >
        <header className="bi-widget-drawer-header">
          <div className="bi-widget-drawer-header-copy">
            <DialogTitle>
              {t(editingExistingWidget ? 'editWidgetTitle' : 'createWidgetTitle')}
            </DialogTitle>
            <p>{t('widgetDrawerDescription')}</p>
          </div>
        </header>
        {editing && (
          <DashboardWidgetEditor
            key={editing.id}
            widget={editing}
            sheetId={sheets.find((sheet) => sheet.id === active)?.serverId ?? 0}
            onCancel={() => setEditorOpen(false)}
            metadata={metadata}
            visualLabel={(value) => d(`visuals.${value}`)}
            onApply={(updated) => {
              const widget = updated;
              void queryClient.invalidateQueries({ queryKey: ['kpi-sheets'] });
              updateWidgets((items) =>
                items.some((item) => item.id === widget.id)
                  ? items.map((item) => (item.id === widget.id ? widget : item))
                  : [...items, widget],
              );
              setEditorOpen(false);
            }}
          />
        )}
      </AppDialog>
    </section>
  );
};

const WidgetEditor = ({
  widget,
  metadata,
  visualLabel,
  onApply,
  onCancel,
}: {
  widget: DashboardWidget;
  sheetId: number;
  metadata: AnalyticsMetadata;
  visualLabel: (value: WidgetVisual) => string;
  onApply: (widget: DashboardWidget) => void;
  onCancel: () => void;
}) => {
  const t = useTranslations('analytics');
  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors },
  } = useForm<WidgetFormValues>({
    resolver: zodResolver(createWidgetFormSchema(t('required'), t('invalid'))),
    defaultValues: {
      measure: widget.query?.measures?.[0] ?? '',
      dimension: widget.query?.dimensions?.[0] ?? '',
      visual: widget.visual,
      title: widget.title,
      color: widget.chartColor ?? '#d4d4d8',
      showValues: widget.showValues ?? false,
    },
  });
  const measure = useWatch({ control, name: 'measure' });
  const visual = useWatch({ control, name: 'visual' });
  const selected = resolveMetric(metadata.datasets, measure);
  return (
    <form
      className="analytics-form"
      noValidate
      onSubmit={handleSubmit(({ measure, dimension, visual, title, color, showValues }) => {
        if (!selected) return;
        onApply({
          ...widget,
          title: title || selected.metric.title,
          chartColor: color,
          showValues,
          visual,
          size: visual === 'card' ? 'small' : visual === 'table' ? 'wide' : 'medium',
          query: {
            measures: [measure],
            dimensions: visual === 'card' || !dimension ? [] : [dimension],
          },
        });
      })}
    >
      <div className="bi-widget-drawer-content">
        <label>
          {t('metric')}
          <ControlledSelect
            aria-invalid={!!errors.measure}
            control={control}
            name="measure"
            onValueChange={() => setValue('dimension', '')}
          >
            <SelectOption value="">{t('selectMetric')}</SelectOption>
            {metadata.datasets.map((dataset) => (
              <SelectOptionGroup key={dataset.slug} label={dataset.title}>
                {dataset.metrics.map((metric) => (
                  <SelectOption key={metric.key} value={metricId(dataset, metric)}>
                    {metric.title}
                  </SelectOption>
                ))}
              </SelectOptionGroup>
            ))}
          </ControlledSelect>
          {errors.measure && <span role="alert">{errors.measure.message}</span>}
        </label>
        <p>{selected?.metric.description}</p>
        <label>
          {t('visual')}
          <ControlledSelect control={control} name="visual">
            {visuals.map((value) => (
              <SelectOption key={value} value={value}>
                {visualLabel(value)}
              </SelectOption>
            ))}
          </ControlledSelect>
        </label>
        {visual !== 'card' && (
          <label>
            {t('groupBy')}
            <ControlledSelect aria-invalid={!!errors.dimension} control={control} name="dimension">
              <SelectOption value="">{t('total')}</SelectOption>
              {selected?.metric.dimensions.map((field) => (
                <SelectOption key={field} value={field}>
                  {['day', 'month', 'year'].includes(field) ? t(field) : field}
                </SelectOption>
              ))}
            </ControlledSelect>
            {errors.dimension && <span role="alert">{errors.dimension.message}</span>}
          </label>
        )}
        <label>
          {t('title')}
          <Input maxLength={160} aria-invalid={!!errors.title} {...register('title')} />
          {errors.title && <span role="alert">{errors.title.message}</span>}
        </label>
        <label>
          {t('chartColor')}
          <Input type="color" aria-invalid={!!errors.color} {...register('color')} />
          {errors.color && <span role="alert">{errors.color.message}</span>}
        </label>
        <label>
          <ControlledCheckbox control={control} name="showValues" />
          {t('showValues')}
        </label>
      </div>
      <WidgetEditorActions onCancel={onCancel} disabled={!selected} />
    </form>
  );
};

const DashboardWidgetEditor = (props: Parameters<typeof WidgetEditor>[0]) =>
  props.widget.kpiQuery || !props.widget.query ? (
    <KpiWidgetEditor
      sheetId={props.sheetId}
      widget={props.widget}
      onApply={props.onApply}
      onCancel={props.onCancel}
    />
  ) : (
    <WidgetEditor {...props} />
  );
