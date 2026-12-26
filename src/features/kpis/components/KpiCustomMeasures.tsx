import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { useTranslations } from 'use-intl';

import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';
import { FieldError } from '@/shared/ui/atoms/field-error/field-error';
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
}

export function KpiCustomMeasures({ columns }: Props) {
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const t = useTranslations('customMeasures');
  const { draft, updateDraft } = useKpiCreate();
  const [inspectedId, setInspectedId] = useState<number | null>(
    draft.customMeasureId ? Number(draft.customMeasureId) : null,
  );
  const {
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

  if (!source) return <p className="text-sm text-text-tertiary">{t('chooseSource')}</p>;

  return (
    <div className="grid min-w-0 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-tertiary">{t('sourceHelp')}</p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setCreating(true)}
          aria-haspopup="dialog"
        >
          <Plus className="size-4" aria-hidden />
          {t('create')}
        </Button>
      </div>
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
      {draft.customMeasureId && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border-brand bg-surface-default p-3 text-sm">
          <Check className="size-4 text-icon-brand" aria-hidden />
          <span className="text-text-secondary">{t('selected')}</span>
          <button
            type="button"
            className="min-w-0 font-medium text-text-link underline-offset-4 hover:underline"
            onClick={() => setInspectedId(Number(draft.customMeasureId))}
          >
            <bdi>{draft.customMeasureTitle}</bdi>
          </button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className="ms-auto"
            onClick={() => {
              updateDraft({ customMeasureId: '', customMeasureTitle: '' });
              setInspectedId(null);
            }}
          >
            {t('clear')}
          </Button>
        </div>
      )}
      <FieldError
        className="not-sr-only text-xs text-text-danger"
        id="custom-measure-selection-error"
      >
        {errors.customMeasureId?.message}
      </FieldError>
      <LoadingSkeleton isPending={list.isLoading} count={2} />
      {list.isError && (
        <div role="alert" className="grid gap-2 text-sm text-text-danger">
          <p>{t('listError')}</p>
          <Button
            type="button"
            variant="secondary"
            className="w-fit"
            onClick={() => void list.refetch()}
          >
            {t('retry')}
          </Button>
        </div>
      )}
      {list.data && (
        <>
          {list.data.results.length === 0 ? (
            <div className="grid justify-items-start gap-2 rounded-lg border border-dashed border-border-default p-5">
              <p className="font-medium text-text-primary">{t('emptyTitle')}</p>
              <p className="text-sm text-text-tertiary">{t('emptyHelp')}</p>
              <Button type="button" variant="secondary" onClick={() => setCreating(true)}>
                {t('create')}
              </Button>
            </div>
          ) : (
            <ul className="grid gap-2" aria-label={t('listTitle')}>
              {list.data.results.map((measure) => (
                <li key={measure.id} className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setInspectedId(measure.id)}
                    aria-expanded={inspectedId === measure.id}
                    aria-controls="custom-measure-detail"
                    className={`grid h-full w-full gap-2 rounded-lg border bg-surface-default p-4 text-start transition-colors hover:border-border-brand focus-visible:outline-2 focus-visible:outline-border-brand ${inspectedId === measure.id ? 'border-border-brand' : 'border-border-default'}`}
                  >
                    <span className="flex min-w-0 items-center justify-between gap-2 font-medium text-text-primary">
                      <bdi className="truncate">{measure.title}</bdi>
                      {String(measure.id) === draft.customMeasureId && (
                        <Check
                          className="size-4 shrink-0 text-icon-brand"
                          aria-label={t('selected')}
                        />
                      )}
                    </span>
                    <code
                      dir="ltr"
                      className="line-clamp-2 text-start text-xs break-all text-text-tertiary"
                    >
                      {measure.expression}
                    </code>
                    <span className="text-xs text-text-link">{t('viewDetails')}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {(list.data.previous || list.data.next) && (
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
          )}
        </>
      )}
      {inspectedId !== null && (
        <section
          id="custom-measure-detail"
          aria-label={t('detailsTitle')}
          className="grid min-w-0 gap-3 rounded-lg border border-border-default bg-surface-default p-4"
          aria-live="polite"
        >
          <h3 className="text-sm font-semibold text-text-primary">{t('detailsTitle')}</h3>
          <LoadingSkeleton isPending={detail.isLoading} count={1} />
          {detail.isError && (
            <div role="alert" className="grid justify-items-start gap-2 text-sm text-text-danger">
              <p>{t('detailError')}</p>
              <Button type="button" variant="secondary" onClick={() => void detail.refetch()}>
                {t('retry')}
              </Button>
            </div>
          )}
          {detail.data && (
            <>
              <p className="font-medium text-text-primary">
                <bdi>{detail.data.title}</bdi>
              </p>
              {detail.data.description && (
                <p className="text-sm text-text-secondary">{detail.data.description}</p>
              )}
              <code
                dir="ltr"
                className="block overflow-x-auto rounded-md bg-surface-muted p-3 text-start text-sm break-all whitespace-pre-wrap text-text-primary"
              >
                {detail.data.expression}
              </code>
              {!matches && (
                <p role="alert" className="text-sm text-text-danger">
                  {t('sourceMismatch')}
                </p>
              )}
              <Button
                type="button"
                className="w-fit"
                disabled={!matches || String(detail.data.id) === draft.customMeasureId}
                onClick={() => {
                  if (detail.data && matches)
                    updateDraft({
                      customMeasureId: String(detail.data.id),
                      customMeasureTitle: detail.data.title,
                    });
                }}
              >
                {t(String(detail.data.id) === draft.customMeasureId ? 'selected' : 'useMeasure')}
              </Button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
