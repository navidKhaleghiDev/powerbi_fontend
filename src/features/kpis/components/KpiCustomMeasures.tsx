import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { KpiCombobox } from '@/features/kpis/molecules/KpiCombobox';
import { Button } from '@/shared/ui/atoms/button/button';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
import { SelectOption } from '@/shared/ui/atoms/select/select';
import { Dialog, DialogTitle } from '@/shared/ui/molecules/dialog/dialog';

import { KpiCustomMeasureForm } from './KpiCustomMeasureForm';
import {
  customMeasureMatchesSource,
  useGetCustomMeasure,
  useGetCustomMeasures,
  type CustomMeasureSource,
} from '../api/custom-measure-api';
import { useKpiCreate } from '../context/useKpiCreate';

import type { KpiTable } from '../api/kpi-api';
import type { KpiCreateDraft } from '../lib/kpi-create-types';

interface Props {
  columns: KpiTable['columns'];
  aggregationField?: ReactNode;
}

export function KpiCustomMeasures({ columns, aggregationField }: Props) {
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const t = useTranslations('customMeasures');
  const { draft, updateDraft } = useKpiCreate();
  const [inspectedId, setInspectedId] = useState<number | null>(
    draft.customMeasureId ? Number(draft.customMeasureId) : null,
  );
  const {
    register,
    formState: { errors },
  } = useFormContext<KpiCreateDraft>();
  const source: CustomMeasureSource | null =
    draft.sourceType === 'semantic'
      ? Number(draft.sourceId) > 0
        ? { semantic_model: Number(draft.sourceId) }
        : null
      : draft.tableName
        ? { mart_name: draft.tableName }
        : null;
  const list = useGetCustomMeasures(source, page);
  const detail = useGetCustomMeasure(inspectedId);
  const matches = detail.data && source && customMeasureMatchesSource(detail.data, source);

  useEffect(() => {
    if (detail.data && detail.data.id === inspectedId && matches) {
      if (String(detail.data.id) !== draft.customMeasureId) {
        updateDraft({
          customMeasureId: String(detail.data.id),
          customMeasureTitle: detail.data.title,
        });
      }
    }
  }, [detail.data, inspectedId, matches, draft.customMeasureId, updateDraft]);

  const options = [...(list.data?.results ?? [])];
  if (detail.data && !options.some((measure) => measure.id === detail.data.id)) {
    options.push(detail.data);
  }
  const selectionRegistration = register('customMeasureId');

  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-4 sm:grid-cols-2">{aggregationField}</div>
      <div className="grid gap-2">
        <label htmlFor="custom-measure-select" className="text-sm font-medium text-text-secondary">
          {t('listTitle')}
        </label>
        <KpiCombobox
          id="custom-measure-select"
          name="customMeasureId"
          inputRef={selectionRegistration.ref}
          value={inspectedId === null ? '' : String(inspectedId)}
          disabled={!source}
          aria-invalid={Boolean(errors.customMeasureId)}
          aria-describedby={errors.customMeasureId ? 'custom-measure-selection-error' : undefined}
          onValueChange={(value) => {
            updateDraft({ customMeasureId: '', customMeasureTitle: '' });
            setInspectedId(value ? Number(value) : null);
          }}
          selectionIndicator="radio"
          optionDescriptions={Object.fromEntries(
            options.map((measure) => [String(measure.id), measure.expression]),
          )}
          clearLabel={t('clear')}
          createLabel={t('create')}
          onCreate={() => setCreating(true)}
          emptyLabel={list.isLoading ? t('loading') : t('emptyTitle')}
          footer={
            list.data && (list.data.previous || list.data.next) ? (
              <nav
                className="flex flex-wrap items-center justify-between gap-2"
                aria-label={t('pagination')}
              >
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!list.data.previous || list.isFetching}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />
                  {t('previous')}
                </Button>
                <span className="text-sm text-text-tertiary">
                  {t('page', { page, count: list.data.count })}
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={!list.data.next || list.isFetching}
                  onClick={() => setPage(page + 1)}
                >
                  {t('next')}
                  <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
                </Button>
              </nav>
            ) : list.isError ? (
              <div role="alert" className="grid gap-2 text-sm text-text-danger">
                <p>{t('listError')}</p>
                <Button type="button" variant="secondary" onClick={() => void list.refetch()}>
                  {t('retry')}
                </Button>
              </div>
            ) : undefined
          }
        >
          <SelectOption value="">{source ? t('chooseMeasure') : t('chooseSource')}</SelectOption>
          {options.map((measure) => (
            <SelectOption key={measure.id} value={String(measure.id)}>
              {measure.title}
            </SelectOption>
          ))}
        </KpiCombobox>
        <FieldError id="custom-measure-selection-error">
          {errors.customMeasureId?.message}
        </FieldError>
      </div>
      {source && (
        <Dialog
          open={creating}
          onClose={() => {
            if (!saving) setCreating(false);
          }}
          className="w-full sm:w-200"
        >
          <DialogTitle className="mb-5 pe-10 text-lg font-semibold">{t('create')}</DialogTitle>
          {creating && (
            <KpiCustomMeasureForm
              source={source}
              columns={columns}
              onCancel={() => setCreating(false)}
              onSavingChange={setSaving}
              onCreated={(measure) => {
                updateDraft({
                  customMeasureId: String(measure.id),
                  customMeasureTitle: measure.title,
                });
                setInspectedId(measure.id);
                setCreating(false);
                setPage(1);
              }}
            />
          )}
        </Dialog>
      )}
      {detail.isError && inspectedId !== null && (
        <div role="alert" className="grid justify-items-start gap-2 text-sm text-text-danger">
          <p>{t('detailError')}</p>
          <Button type="button" variant="secondary" onClick={() => void detail.refetch()}>
            {t('retry')}
          </Button>
        </div>
      )}
      {detail.data && !matches && inspectedId !== null && (
        <p role="alert" className="text-sm text-text-danger">
          {t('sourceMismatch')}
        </p>
      )}
    </div>
  );
}
