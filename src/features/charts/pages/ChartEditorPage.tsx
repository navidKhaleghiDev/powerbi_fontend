import { ArrowLeft, Save, Trash2 } from 'lucide-react';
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
import { Button } from '@/shared/ui/atoms/button/button';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [attemptedSave, setAttemptedSave] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const nameErrorId = useId();
  const nameInvalid = attemptedSave && !sheet.widgetTitle.trim();
  const [catalogWidth, setCatalogWidth] = useState(240);
  const preferredSemanticModelId = /^semantic:(\d+)$/.exec(sheet.table)?.[1];

  return (
    <>
      <div className="nb-workbook-backbar">
        <Button type="button" variant="ghost" onClick={onBack}>
          <ArrowLeft size={18} aria-hidden />
          {locale === 'fa' ? 'بازگشت' : 'Back'}
        </Button>
        <div className="nb-workbook-backbar-actions">
          {attemptedSave && !canSave && !nameInvalid && (
            <span role="alert" className="nb-workbook-save-message">
              {t('chartSaveIncomplete')}
            </span>
          )}
          {saveMessage && (
            <span
              role={saveMessageIsError ? 'alert' : 'status'}
              className="nb-workbook-save-message"
            >
              {saveMessage}
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            className="nb-sheet-delete-action"
            disabled={!sheet.savedChartId || saving || deleting}
            title={sheet.savedChartId ? t('deleteSavedChart') : t('noSavedChart')}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 size={16} aria-hidden />
            {t('deleteSavedChart')}
          </Button>
          <Button
            type="button"
            className="nb-sheet-save-action"
            disabled={saving || deleting}
            title={
              sheet.savedChartId
                ? t('updateChart')
                : canSave
                  ? t('saveChart')
                  : !sheet.widgetTitle.trim()
                    ? t('chartNameRequired')
                    : t('chartSaveIncomplete')
            }
            onClick={() => {
              setAttemptedSave(true);
              if (!sheet.widgetTitle.trim()) {
                nameInput.current?.focus();
                return;
              }
              if (canSave) onSave();
            }}
          >
            <Save size={16} aria-hidden />
            {t(sheet.savedChartId ? 'updateChart' : 'saveChart')}
          </Button>
        </div>
      </div>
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
                  onSwap={() => onEdit({ transposed: !sheet.transposed })}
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
                  <header className="nb-chart-preview-heading">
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
                      onChange={(event) =>
                        onEdit({ name: event.target.value, widgetTitle: event.target.value })
                      }
                    />
                    {nameInvalid && (
                      <p id={nameErrorId} className="nb-chart-name-error" role="alert">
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
      <Dialog
        open={confirmDelete && Boolean(sheet.savedChartId)}
        onClose={() => setConfirmDelete(false)}
      >
        <header>
          <DialogTitle>{t('deleteSavedChart')}</DialogTitle>
        </header>
        <p>{t('confirmDeleteSavedChart')}</p>
        <footer className="app-confirm-actions">
          <Button type="button" variant="outline" onClick={() => setConfirmDelete(false)}>
            {locale === 'fa' ? 'انصراف' : 'Cancel'}
          </Button>
          <Button
            type="button"
            disabled={deleting}
            onClick={() => onDelete(() => setConfirmDelete(false))}
          >
            {locale === 'fa' ? 'حذف' : 'Delete'}
          </Button>
        </footer>
        {deleteError && <p role="alert">{deleteError}</p>}
      </Dialog>
    </>
  );
}
