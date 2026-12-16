import { Link, useNavigate, useParams } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { useTranslations } from 'use-intl';

import { KpiCreateHeader } from '@/features/kpis/components/KpiCreateHeader';
import { useKpiCreate } from '@/features/kpis/context/useKpiCreate';
import { KpiStepper } from '@/features/kpis/molecules/KpiStepper';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { Textarea } from '@/shared/ui/atoms/textarea/textarea';

export function KpiDetailsPage() {
  const { locale } = useParams({ from: '/$locale' });
  const navigate = useNavigate();
  const { draft, updateDraft } = useKpiCreate();
  const t = useTranslations('kpiCreate');
  const [error, setError] = useState<string | null>(null);

  const continueToData = () => {
    if (!draft.name.trim()) {
      setError(t('validationName'));
      return;
    }
    void navigate({ to: '/$locale/kpi/new/data', params: { locale } });
  };

  return (
    <section className="min-h-[100%] bg-[var(--surface-muted)] p-6 text-[var(--text-primary)] sm:p-8 lg:p-10">
      <Link
        to="/$locale/kpi"
        params={{ locale }}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-[var(--icon-info)] hover:underline"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {t('backToIndicators')}
      </Link>

      <KpiStepper current={1} />

      <KpiCreateHeader description={t('detailsDescription')} />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form
          className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5 sm:p-6"
          onSubmit={(event) => {
            event.preventDefault();
            continueToData();
          }}
        >
          <div className="grid gap-5">
            <Input
              label={t('indicatorName')}
              placeholder={t('namePlaceholder')}
              value={draft.name}
              error={error ?? undefined}
              onChange={(event) => {
                updateDraft({ name: event.target.value });
                if (error) setError(null);
              }}
            />

            <div className="grid gap-2">
              <label htmlFor="kpi-description">{t('indicatorDescription')}</label>
              <Textarea
                id="kpi-description"
                rows={4}
                placeholder={t('descriptionPlaceholder')}
                value={draft.description}
                onChange={(event) => updateDraft({ description: event.target.value })}
              />
            </div>

            <div>
              <Button type="submit">{t('continue')}</Button>
            </div>
          </div>
        </form>

        <aside className="h-fit rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-default)] p-5">
          <h2 className="m-0 text-sm font-semibold text-[var(--text-primary)]">
            {t('summaryTitle')}
          </h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <div>
              <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryName')}</dt>
              <dd className="m-0 mt-1 font-medium text-[var(--text-primary)]">
                {draft.name || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--text-tertiary)]">{t('summaryDescription')}</dt>
              <dd className="m-0 mt-1 whitespace-pre-wrap text-[var(--text-secondary)]">
                {draft.description || '—'}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
