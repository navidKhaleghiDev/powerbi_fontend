import { Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { toChartSheet } from '@/features/charts/lib/chart-mapping';
import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { LoadingSkeleton } from '@/shared/components/molecules/LoadingSkeleton';
import { Button } from '@/shared/ui/atoms/button/button';

import { useGetFinancialPreview, usePostFinancialDashboard } from '../api/financial-dashboard-api';

import type { FinancialDraft } from '../lib/financial-form';

interface PropsType {
  draft: FinancialDraft;
  onEdit: () => void;
}

export function FinancialDashboardPreview({ draft, onEdit }: PropsType) {
  const [started, setStarted] = useState(false);
  const locale = useLocale();
  const t = useTranslations('financialDashboards');
  const navigate = useNavigate();
  const results = useGetFinancialPreview(draft);
  const { mutation, progress } = usePostFinancialDashboard();
  const pending = results.some((result) => result.isPending || result.isFetching);
  const failed = results.some((result) => result.isError);

  async function save() {
    if (mutation.isPending || mutation.isSuccess) return;
    setStarted(true);
    try {
      const dashboardId = await mutation.mutateAsync(draft);
      await navigate({
        to: '/$locale/reports/dashboard/$dashboardId',
        params: { locale, dashboardId: String(dashboardId) },
      });
    } catch {
      // The mutation retains the error and confirmed save checkpoint for explicit retry.
    }
  }

  return (
    <section className="grid min-w-0 gap-6" aria-label={t('previewTitle')}>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="grid min-w-0 gap-2">
          <h1 className="m-0 text-2xl font-semibold wrap-break-word">{draft.title}</h1>
          <p className="m-0 text-sm text-text-secondary">{t('previewDescription')}</p>
          <p className="m-0 text-xs text-text-tertiary">{t('previewLimit')}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" disabled={started} onClick={onEdit}>
            {t('editSetup')}
          </Button>
          <Button
            type="button"
            disabled={mutation.isPending || mutation.isSuccess || (!started && (pending || failed))}
            onClick={() => void save()}
          >
            {t(mutation.isPending ? 'saving' : mutation.isError ? 'resume' : 'save')}
          </Button>
        </div>
      </header>
      {pending && !started && (
        <p role="status" className="m-0 text-sm text-text-secondary">
          {t('previewPending')}
        </p>
      )}
      {failed && !started && (
        <div
          role="alert"
          className="rounded-lg border border-border-danger bg-surface-danger-subtle p-4 text-sm text-text-danger"
        >
          <p>{t('previewFailed')}</p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              results.forEach((result) => {
                if (result.isError) void result.refetch();
              });
            }}
          >
            {t('retry')}
          </Button>
        </div>
      )}
      {progress && (
        <p role="status" className="m-0 text-sm text-text-secondary">
          {t('saveProgress', { count: progress.attached, total: draft.widgets.length })}
        </p>
      )}
      {mutation.isError && (
        <div
          role="alert"
          className="grid gap-3 rounded-lg border border-border-danger bg-surface-danger-subtle p-4 text-sm text-text-danger"
        >
          <p className="m-0">{t('saveFailed')}</p>
          <p className="m-0 break-words">{mutation.error.message}</p>
          {progress && (
            <Link
              className="text-text-link underline"
              to="/$locale/reports/dashboard/$dashboardId"
              params={{ locale, dashboardId: String(progress.dashboardId) }}
            >
              {t('openPartial')}
            </Link>
          )}
        </div>
      )}
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        {draft.widgets.map(({ id, chart }, index) => {
          const result = results[index];
          const sheet = toChartSheet(
            { ...chart, id: -index - 1, semantic_model: draft.sourceId },
            id,
          );
          return (
            <article
              key={id}
              className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border-subtle bg-surface-default"
            >
              <h2 className="m-0 border-b border-border-subtle px-5 py-4 text-sm font-semibold">
                {chart.title}
              </h2>
              <div className="flex h-80 min-w-0 flex-col overflow-auto p-4">
                {result?.isPending ? (
                  <LoadingSkeleton isPending count={1} />
                ) : result?.isError ? (
                  <p role="alert" className="text-sm text-text-danger">
                    {result.error.message}
                  </p>
                ) : result?.data?.y.length ? (
                  <WorkbookResult sheet={sheet} queryResult={result.data} dashboard />
                ) : (
                  <p className="m-auto text-sm text-text-tertiary">{t('emptyPreview')}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
