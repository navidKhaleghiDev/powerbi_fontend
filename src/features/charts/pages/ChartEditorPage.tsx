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

      <div className="nb-workbook-stage">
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
            className="nb-catalog-resizer"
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
            <div className="nb-workbook-plot">
              <WorkbookResult
                key={sheet.id}
                sheet={sheet}
                onEdit={onEdit}
                header={
                  <header className="flex min-w-0 flex-1 items-center border-0 p-0">
                    <input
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
