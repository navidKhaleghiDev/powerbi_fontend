import { zodResolver } from '@hookform/resolvers/zod';
import { useRef, useState, type CSSProperties } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useLocale } from 'use-intl';

import { DashboardBuilderAside } from './DashboardBuilderAside';
import { DashboardBuilderCanvas } from './DashboardBuilderCanvas';
import { DashboardBuilderDrag } from './DashboardBuilderDrag';
import { DashboardBuilderHeader } from './DashboardBuilderHeader';
import { DashboardLibraryResize } from './DashboardLibraryResize';
import {
  useGetBuilderCharts,
  usePostBuilderDashboard,
  usePutBuilderDashboard,
} from '../api/dashboard-builder-api';
import { dashboardBuilderSchema, type DashboardBuilderValues } from '../lib/dashboard-builder-form';

import type { SaveBuilderDashboardInput } from '../api/dashboard-builder-persistence';

interface PropsType {
  dashboardId?: number;
  initialValues: DashboardBuilderValues;
}

interface BuilderStyles extends CSSProperties {
  '--nb-dashboard-library-width': string;
}

export function DashboardBuilder({ dashboardId, initialValues }: PropsType) {
  const [libraryWidth, setLibraryWidth] = useState(360);
  const [libraryTab, setLibraryTab] = useState<'sheets' | 'indicators'>('sheets');
  const [submittedDraft, setSubmittedDraft] = useState<SaveBuilderDashboardInput | null>(null);
  const libraryRef = useRef<HTMLElement>(null);
  const saving = useRef(false);
  const originalValues = useRef(initialValues);
  const form = useForm<DashboardBuilderValues>({
    resolver: zodResolver(dashboardBuilderSchema),
    defaultValues: initialValues,
  });
  const ids = useWatch({ control: form.control, name: 'selectedIds' });
  const locale = useLocale();
  const charts = useGetBuilderCharts(ids);
  const create = usePostBuilderDashboard();
  const update = usePutBuilderDashboard(dashboardId);
  const mutation = dashboardId === undefined ? create : update;
  const locked = submittedDraft !== null;
  const style: BuilderStyles = { '--nb-dashboard-library-width': `${libraryWidth}px` };

  function openLibrary(tab: 'sheets' | 'indicators') {
    setLibraryTab(tab);
    libraryRef.current?.scrollIntoView({ block: 'nearest' });
    libraryRef.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }

  async function submit(values: DashboardBuilderValues) {
    if (saving.current) return;
    saving.current = true;
    const snapshot = submittedDraft ?? {
      values,
      existingChartIds: [...originalValues.current.selectedIds],
      existingIndicatorIds: [...originalValues.current.selectedIndicatorIds],
      chartsById: new Map(
        charts.flatMap((query) =>
          query.data ? [[query.data.chart.id, query.data.chart] as const] : [],
        ),
      ),
    };
    setSubmittedDraft(snapshot);
    form.clearErrors('root.serverError');
    try {
      await mutation.mutateAsync(snapshot);
    } catch (error) {
      form.setError('root.serverError', {
        message: error instanceof Error ? error.message : String(error),
      });
    } finally {
      saving.current = false;
    }
  }

  return (
    <FormProvider {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          if (event.target === event.currentTarget) void form.handleSubmit(submit)(event);
        }}
        className="nb-dashboard-builder-page flex h-full min-h-0 flex-col gap-4 overflow-hidden bg-background-canvas px-6 pt-5 pb-6 text-text-primary [@media(max-width:720px)]:overflow-auto [@media(max-width:720px)]:px-3"
        dir={locale === 'fa' ? 'rtl' : 'ltr'}
      >
        <DashboardBuilderHeader
          isEditing={dashboardId !== undefined}
          disabled={mutation.isPending || charts.some((query) => !query.data)}
        />
        {form.formState.errors.root?.serverError && (
          <p role="alert" className="m-0 text-sm text-text-danger">
            {form.formState.errors.root.serverError.message}
          </p>
        )}
        <DashboardBuilderDrag disabled={locked}>
          <div
            inert={locked}
            className="grid min-h-0 flex-1 grid-cols-[minmax(260px,var(--nb-dashboard-library-width,360px))_8px_minmax(0,1fr)] gap-2 [@media(max-width:720px)]:flex-none [@media(max-width:720px)]:grid-cols-[minmax(0,1fr)]"
            style={style}
          >
            <DashboardBuilderAside
              activeTab={libraryTab}
              onTabChange={setLibraryTab}
              libraryRef={libraryRef}
            />
            <DashboardLibraryResize width={libraryWidth} onWidthChange={setLibraryWidth} />
            <DashboardBuilderCanvas
              charts={charts}
              isEditing={dashboardId !== undefined}
              disabled={locked}
              onOpenLibrary={openLibrary}
            />
          </div>
        </DashboardBuilderDrag>
      </form>
    </FormProvider>
  );
}
