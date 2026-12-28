import { LineChart, X } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { DashboardFilterControls } from '@/features/kpis/organisms/ChartFilterControls';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import { DashboardFilterForm } from './DashboardFilterForm';
import { getBuilderFilterChartIds, type DashboardWidgetEdit } from '../lib/dashboard-builder';

import type { KpiChart, KpiChartFilterSelection, KpiChartType } from '@/features/kpis/api/kpi-api';

const chartTypeOptions: KpiChartType[] = ['bar', 'line', 'pie', 'table', 'number'];

export interface DashboardBuilderDrawerState {
  view: 'filters' | 'widget';
  widgetId: number | null;
  filterScope?: 'dashboard' | 'chart';
}

interface DashboardBuilderDrawerProps {
  title: string;
  initialState: DashboardBuilderDrawerState;
  selectedIds: number[];
  drawerCharts: KpiChart[];
  filterSelections: KpiChartFilterSelection[];
  widgetEdits: Record<number, DashboardWidgetEdit>;
  onApply: (filters: KpiChartFilterSelection[], edits: Record<number, DashboardWidgetEdit>) => void;
  onClose: () => void;
}

export function DashboardBuilderDrawer({
  title,
  initialState,
  selectedIds,
  drawerCharts,
  filterSelections,
  widgetEdits,
  onApply,
  onClose: closeDrawer,
}: DashboardBuilderDrawerProps) {
  const [creatingFilter, setCreatingFilter] = useState(initialState.filterScope === 'chart');
  const [drawerView, setDrawerView] = useState(initialState.view);
  const [draftFilterSelections, setDraftFilterSelections] = useState(filterSelections);
  const activeWidgetChart = drawerCharts.find((chart) => chart.id === initialState.widgetId);
  const chartScopedFilters = initialState.filterScope === 'chart';
  const filterChartIds = getBuilderFilterChartIds(
    selectedIds,
    chartScopedFilters ? initialState.widgetId : undefined,
  );
  const filterCharts = drawerCharts.filter((chart) => filterChartIds.includes(chart.id));
  const activeWidgetEdit = activeWidgetChart
    ? (widgetEdits[activeWidgetChart.id] ?? {
        title: activeWidgetChart.title,
        type: activeWidgetChart.info?.chart_type ?? activeWidgetChart.info?.type ?? 'bar',
      })
    : undefined;
  const {
    register,
    control,
    handleSubmit,
    formState: { isDirty },
  } = useForm<DashboardWidgetEdit>({
    defaultValues: activeWidgetEdit ?? { title: '', type: 'bar' },
  });
  const draftTitle = useWatch({ control, name: 'title' });
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');
  const management = useTranslations('chartManagement');
  const kpi = useTranslations('kpis');
  const applyChanges = handleSubmit((edit) => {
    const edits =
      activeWidgetChart && isDirty ? { ...widgetEdits, [activeWidgetChart.id]: edit } : widgetEdits;
    onApply(draftFilterSelections, edits);
  });
  return (
    <Dialog
      open
      onClose={closeDrawer}
      className="nb-dashboard-builder-drawer [inset:0_auto_0_0]! flex! h-dvh! max-h-dvh! w-[min(400px,100vw)]! max-w-screen! [translate:0_0]! flex-col overflow-hidden! rounded-[0_8px_8px_0]! border-0! bg-white! p-0! text-[#111827]! scheme-light shadow-[8px_0_24px_#0a14242e]! [&>.app-dialog-close]:hidden"
    >
      <div
        className="flex min-h-0 flex-1 flex-col text-[#111827]"
        dir={locale === 'fa' ? 'rtl' : 'ltr'}
      >
        <header className="flex flex-none items-center justify-between gap-4 px-6 pt-6 pb-4 [&_h2]:m-0 [&_h2]:text-xl [&_h2]:leading-[1.4] [&_h2]:font-semibold [&_h2]:text-[#111827] [&_p]:mt-0.5 [&_p]:text-xs [&_p]:text-[#4b5563]">
          <div>
            <DialogTitle>
              {drawerView === 'widget' && activeWidgetChart
                ? builder('editWidget', {
                    name: draftTitle ?? activeWidgetChart.title,
                  })
                : chartScopedFilters && activeWidgetChart
                  ? builder('filterWidget', { name: activeWidgetChart.title })
                  : builder('filters')}
            </DialogTitle>
            <p>
              {activeWidgetChart && (drawerView === 'widget' || chartScopedFilters)
                ? activeWidgetChart.title
                : title}
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="flex-none text-[#4b5563]"
            aria-label={builder('closeDrawer')}
            onClick={closeDrawer}
          >
            <X size={20} aria-hidden />
          </Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col gap-5.5 overflow-y-auto px-6 pt-2 pb-6">
          {drawerView === 'filters' ? (
            <>
              <section className="grid gap-3 [&>h3]:m-0 [&>h3]:border-b [&>h3]:border-[#e5e7eb] [&>h3]:pb-2 [&>h3]:text-sm [&>h3]:font-medium [&>h3]:text-[#374151] [&>p]:m-0 [&>p]:text-[13px] [&>p]:text-[#64748b]">
                <h3>{builder(chartScopedFilters ? 'chartFilters' : 'filters')}</h3>
                {filterCharts.length ? (
                  <DashboardFilterControls
                    charts={filterCharts}
                    selections={draftFilterSelections}
                    onChange={setDraftFilterSelections}
                  />
                ) : (
                  <p>{builder('filtersEmpty')}</p>
                )}
                {creatingFilter ? (
                  <DashboardFilterForm
                    chartIds={filterChartIds}
                    chartScoped={chartScopedFilters}
                    chart={chartScopedFilters ? activeWidgetChart : undefined}
                    onComplete={() => setCreatingFilter(false)}
                  />
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!filterChartIds.length}
                    onClick={() => setCreatingFilter(true)}
                  >
                    {chartScopedFilters ? builder('createChartFilter') : management('createFilter')}
                  </Button>
                )}
              </section>
            </>
          ) : activeWidgetChart && activeWidgetEdit ? (
            <>
              <Button
                type="button"
                variant="ghost"
                className="self-start px-0! text-[#2647b1]!"
                onClick={() => setDrawerView('filters')}
              >
                {builder('backToFilters')}
              </Button>
              <label className="grid gap-1 text-sm text-[#374151] [&_:is([data-slot=input],[data-slot=select-trigger])]:min-h-10 [&_:is([data-slot=input],[data-slot=select-trigger])]:rounded-[4px] [&_:is([data-slot=input],[data-slot=select-trigger])]:border-[#d1d5db]! [&_:is([data-slot=input],[data-slot=select-trigger])]:bg-white! [&_:is([data-slot=input],[data-slot=select-trigger])]:text-sm [&_:is([data-slot=input],[data-slot=select-trigger])]:text-[#111827]! [&_:is([data-slot=input],[data-slot=select-trigger])]:scheme-light [&_:is([data-slot=input],[data-slot=select-trigger])]:[-webkit-text-fill-color:#111827]">
                <span>{builder('widgetTitle')}</span>
                <Input {...register('title')} maxLength={100} />
              </label>
              <label className="grid gap-1 text-sm text-[#374151] [&_:is([data-slot=input],[data-slot=select-trigger])]:min-h-10 [&_:is([data-slot=input],[data-slot=select-trigger])]:rounded-[4px] [&_:is([data-slot=input],[data-slot=select-trigger])]:border-[#d1d5db]! [&_:is([data-slot=input],[data-slot=select-trigger])]:bg-white! [&_:is([data-slot=input],[data-slot=select-trigger])]:text-sm [&_:is([data-slot=input],[data-slot=select-trigger])]:text-[#111827]! [&_:is([data-slot=input],[data-slot=select-trigger])]:scheme-light [&_:is([data-slot=input],[data-slot=select-trigger])]:[-webkit-text-fill-color:#111827]">
                <span>{builder('widgetType')}</span>
                <Controller
                  name="type"
                  control={control}
                  render={({ field }) => (
                    <SelectField
                      name={field.name}
                      value={field.value}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      onValueChange={(value) => {
                        const type = chartTypeOptions.find((option) => option === value);
                        if (type) field.onChange(type);
                      }}
                    >
                      {chartTypeOptions.map((type) => (
                        <SelectOption key={type} value={type}>
                          {kpi(`chartTypes.${type}`)}
                        </SelectOption>
                      ))}
                    </SelectField>
                  )}
                />
              </label>
              <section className="grid gap-3 [&>h3]:m-0 [&>h3]:border-b [&>h3]:border-[#e5e7eb] [&>h3]:pb-2 [&>h3]:text-sm [&>h3]:font-medium [&>h3]:text-[#374151] [&>p]:m-0 [&>p]:text-[13px] [&>p]:text-[#64748b]">
                <h3>{builder('dataSource')}</h3>
                <div className="flex min-h-16 items-center gap-3 rounded-md border border-[#e5e7eb] bg-white px-3 py-2.5 text-[#475569] [&_span]:truncate [&_span]:text-xs [&_span]:text-[#64748b] [&_strong]:truncate [&_strong]:text-sm [&_strong]:text-[#111827] [&>div]:grid [&>div]:min-w-0 [&>div]:gap-1">
                  <LineChart size={18} aria-hidden />
                  <div>
                    <strong>{activeWidgetChart.title}</strong>
                    <span>{activeWidgetChart.table_name}</span>
                  </div>
                </div>
              </section>
            </>
          ) : (
            <p role="status">{kpi('loading')}</p>
          )}
        </div>
        <footer className="flex flex-none gap-3 border-t border-[#e5e7eb] bg-[#f4f7fa] px-6 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] [direction:ltr] [&>button]:min-h-10 [&>button]:min-w-[90px] [&>button]:flex-1 [&>button[data-variant=outline]]:border! [&>button[data-variant=outline]]:border-[#2453cf]! [&>button[data-variant=outline]]:bg-white! [&>button[data-variant=outline]]:text-[#2647b1]!">
          <Button type="button" onClick={applyChanges}>
            {drawerView === 'filters' ? builder('applyFilters') : builder('applyChanges')}
          </Button>
          <Button type="button" variant="outline" onClick={closeDrawer}>
            {builder('cancel')}
          </Button>
        </footer>
      </div>
    </Dialog>
  );
}
