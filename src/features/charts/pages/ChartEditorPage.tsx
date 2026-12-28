import { useId, useRef, useState, type CSSProperties } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { WorkbookAxisShelf } from '@/features/charts/organisms/WorkbookAxisShelf';
import { WorkbookFilterShelf } from '@/features/charts/organisms/WorkbookFilterShelf';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import {
  WorkbookSheetSettings,
  type FilterEditorState,
} from '@/features/charts/organisms/WorkbookSheetSettings';
import { WorkbookTableCatalog } from '@/features/charts/organisms/WorkbookTableCatalog';
import {
  axisField,
  type AxisShelf,
  type Sheet,
  type WorkbookFilter,
} from '@/features/dashboards/lib/local-workbook';
import { Input } from '@/shared/ui/atoms/input/input';

import { ChartEditorHeader } from '../organisms/ChartEditorPageHeader';

import type { CatalogField } from '@/features/dashboards/lib/workbook-drag';
import type { KpiAggregation } from '@/features/kpis/api/kpi-api';

interface Props {
  sheet: Sheet;
  dimensionType?: string;
  filterEditor?: FilterEditorState;
  canSave: boolean;
  saving: boolean;
  deleting: boolean;
  saveMessage: string;
  saveMessageIsError: boolean;
  deleteError?: string;

  onBack: () => void;
  onSave: () => void;
  onDelete: (onSuccess: () => void) => void;

  onAssignColumn: (field: CatalogField, shelf: AxisShelf | 'filters') => void;

  onAggregationChange: (field: 'dimension' | 'measure', aggregation: KpiAggregation) => void;

  onClearAxis: (field: 'dimension' | 'measure') => void;
  onEdit: (patch: Partial<Sheet>) => void;
  onConfigureFilter: (condition: WorkbookFilter) => void;
  onApplyFilter: (condition: WorkbookFilter) => void;
  onApplyFilterRange: (conditions: WorkbookFilter[]) => void;
  onCancelFilter: () => void;
  onRemoveFilter: (condition: WorkbookFilter) => void;
}

const workbookContentClassName = `
  grid h-full min-h-0 min-w-0 content-stretch
  grid-cols-[minmax(13rem,16rem)_minmax(0,1fr)]
  grid-rows-[auto_auto_auto_minmax(0,1fr)]
  [grid-template-areas:'appearance_columns'_'appearance_rows'_'appearance_filters'_'appearance_plot']
  gap-x-3 gap-y-0.5
  px-[0.45rem] pb-[0.45rem] pt-0

  rtl:grid-cols-[minmax(0,1fr)_minmax(13rem,16rem)]
  rtl:[grid-template-areas:'columns_appearance'_'rows_appearance'_'filters_appearance'_'plot_appearance']

  [@media(max-width:760px)]:grid-cols-1
  [@media(max-width:760px)]:grid-rows-[auto]
  [@media(max-width:760px)]:[grid-template-areas:'columns'_'rows'_'filters'_'appearance'_'plot']

  [@media(max-width:760px)]:rtl:grid-cols-1
  [@media(max-width:760px)]:rtl:[grid-template-areas:'columns'_'rows'_'filters'_'appearance'_'plot']

  [@media(max-width:680px)]:[.nb-workbook-detail-view_&]:h-auto
`;
export function ChartEditorPage({
  sheet,
  dimensionType,
  filterEditor,
  canSave,
  saving,
  deleting,
  saveMessage,
  saveMessageIsError,
  deleteError,
  onBack,
  onSave,
  onDelete,
  onAssignColumn,
  onAggregationChange,
  onClearAxis,
  onEdit,
  onConfigureFilter,
  onApplyFilter,
  onApplyFilterRange,
  onCancelFilter,
  onRemoveFilter,
}: Props) {
  const t = useTranslations('localWorkbook');
  const locale = useLocale();

  const [attemptedSave, setAttemptedSave] = useState(false);
  const [catalogWidth, setCatalogWidth] = useState(240);

  const nameInput = useRef<HTMLInputElement>(null);
  const nameErrorId = useId();

  const isNameEmpty = !sheet.widgetTitle.trim();
  const nameInvalid = attemptedSave && isNameEmpty;

  const preferredSemanticModelId = /^semantic:(\d+)$/.exec(sheet.table)?.[1];

  return (
    <>
      <ChartEditorHeader
        hasSavedChart={Boolean(sheet.savedChartId)}
        canSave={canSave}
        nameInvalid={isNameEmpty}
        saving={saving}
        deleting={deleting}
        saveMessage={saveMessage}
        saveMessageIsError={saveMessageIsError}
        deleteError={deleteError}
        onBack={onBack}
        onSave={onSave}
        onDelete={onDelete}
        onValidate={() => setAttemptedSave(true)}
        onFocusName={() => nameInput.current?.focus()}
      />

      <div className="flex min-h-0 flex-1 flex-col">
        <div
          className="nb-workbook-body nb-workbook-sheet"
          style={
            {
              '--catalog-resize-width': `${catalogWidth}px`,
            } as CSSProperties
          }
        >
          <WorkbookTableCatalog
            preferredSemanticModelId={
              preferredSemanticModelId ? Number(preferredSemanticModelId) : undefined
            }
            onColumnPick={onAssignColumn}
          />

          <div
            className="absolute inset-y-4 inset-s-[calc(var(--catalog-resize-width,240px)+10px)] z-3 w-2.5 cursor-col-resize touch-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:bg-[#d7e2f0] after:transition-colors after:duration-120 after:ease-[ease] after:content-[''] hover:rounded-[5px] hover:after:bg-[#527ac5] focus-visible:rounded-[5px] focus-visible:[outline:none] focus-visible:after:bg-[#527ac5] [@media(max-width:760px)]:hidden"
            role="separator"
            tabIndex={0}
            aria-label={locale === 'fa' ? 'تغییر عرض فهرست' : 'Resize catalog'}
            aria-orientation="vertical"
            aria-valuemin={180}
            aria-valuemax={460}
            aria-valuenow={catalogWidth}
            onKeyDown={(event) => {
              if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                event.preventDefault();

                const direction = locale === 'fa' ? -1 : 1;

                setCatalogWidth((width) =>
                  Math.max(
                    180,
                    Math.min(460, width + (event.key === 'ArrowRight' ? 16 : -16) * direction),
                  ),
                );
              }
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);

              const start = event.clientX;
              const width = catalogWidth;
              const direction = locale === 'fa' ? -1 : 1;
              const target = event.currentTarget;

              const move = (e: PointerEvent) =>
                setCatalogWidth(
                  Math.max(180, Math.min(460, width + (e.clientX - start) * direction)),
                );

              const stop = () => {
                target.removeEventListener('pointermove', move);
                target.removeEventListener('pointerup', stop);
                target.removeEventListener('pointercancel', stop);
              };

              target.addEventListener('pointermove', move);
              target.addEventListener('pointerup', stop);
              target.addEventListener('pointercancel', stop);
            }}
          />
          <div className={workbookContentClassName}>
            {(['columns', 'rows'] as const).map((shelf) => {
              const field = axisField(sheet, shelf);

              return (
                <WorkbookAxisShelf
                  key={shelf}
                  shelf={shelf}
                  value={sheet[field]}
                  kind={field}
                  aggregation={sheet.aggregation}
                  dimensionType={field === 'dimension' ? dimensionType : undefined}
                  sheet={sheet}
                  onEdit={onEdit}
                  onAssign={onAssignColumn}
                  onAggregationChange={(aggregation) => onAggregationChange(field, aggregation)}
                  onClear={() => onClearAxis(field)}
                  onSwap={() =>
                    onEdit({
                      transposed: !sheet.transposed,
                    })
                  }
                />
              );
            })}

            <WorkbookFilterShelf
              key={sheet.id}
              table={sheet.table}
              filters={sheet.filters}
              editor={filterEditor}
              onPick={(field) => onAssignColumn(field, 'filters')}
              onConfigure={onConfigureFilter}
              onApply={onApplyFilter}
              onApplyRange={onApplyFilterRange}
              onCancel={onCancelFilter}
              onRemove={onRemoveFilter}
            />

            <WorkbookSheetSettings sheet={sheet} dimensionType={dimensionType} onEdit={onEdit} />
            <div className="nb-workbook-plot mt-2 flex min-h-0 min-w-0 flex-col items-stretch gap-3.5 overflow-hidden rounded-lg border border-[#d5e0efd9] bg-white/88 p-5 shadow-[0_4px_18px_rgba(40,67,110,0.04)] backdrop-blur-[14px] [grid-area:plot] [@media(max-width:680px)]:[.nb-workbook-detail-view_&]:min-h-88 [@media(max-width:760px)]:p-3">
              <WorkbookResult
                key={sheet.id}
                sheet={sheet}
                onEdit={onEdit}
                header={
                  <header className="flex min-w-0 flex-1 items-center border-0 p-0">
                    <Input
                      ref={nameInput}
                      aria-label={t('chartName')}
                      aria-invalid={nameInvalid || undefined}
                      aria-describedby={nameInvalid ? nameErrorId : undefined}
                      value={sheet.widgetTitle}
                      placeholder={t('chartName')}
                      required
                      maxLength={100}
                      dir={locale === 'fa' ? 'rtl' : 'ltr'}
                      className="min-h-9 w-full max-w-110 rounded-md border border-transparent bg-transparent px-2 py-1 text-[19px] font-bold text-[#17243b] outline-none placeholder:font-normal placeholder:text-[#788aa3] hover:border-[#b7ccec] hover:bg-white focus-visible:border-[#b7ccec] focus-visible:bg-white aria-invalid:border-[#dc3545] aria-invalid:bg-[#fff7f7] aria-invalid:shadow-[0_0_0_1px_#dc3545]"
                      onChange={(event) =>
                        onEdit({
                          name: event.target.value,
                          widgetTitle: event.target.value,
                        })
                      }
                    />

                    {nameInvalid && (
                      <p
                        id={nameErrorId}
                        className="ms-2 mt-1.5 text-[13px] text-[#b42332]"
                        role="alert"
                      >
                        {t('chartNameRequired')}
                      </p>
                    )}
                  </header>
                }
              />
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
