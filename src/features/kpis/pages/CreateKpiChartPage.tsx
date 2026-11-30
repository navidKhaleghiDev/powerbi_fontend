import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { createKpiChart, getKpiAvailableTables } from '@/features/kpis/api/kpi-api';
import { isValidChart, newChart, toKpiChart } from '@/features/kpis/lib/chart-draft';
import { KpiChartEditor } from '@/features/kpis/organisms/KpiChartEditor';
import { Button } from '@/shared/ui/atoms/button/button';

export const CreateKpiChartPage = () => {
  const t = useTranslations('kpis');
  const home = useTranslations('dashboardHome');
  const locale = useLocale();
  const client = useQueryClient();
  const [chart, setChart] = useState(newChart);
  const tables = useQuery({
    queryKey: ['kpi-tables'],
    queryFn: ({ signal }) => getKpiAvailableTables(signal),
  });
  const create = useMutation({
    mutationFn: () => createKpiChart(toKpiChart(chart, 0)),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['kpi-charts'] });
    },
  });

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <Link
        to="/$locale/dashboard"
        params={{ locale }}
        className="text-sm text-sky-700 underline-offset-4 hover:underline"
      >
        {home('backToDashboard')}
      </Link>
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">{home('createChart')}</h1>
        <p className="text-slate-600">{home('createChartHelp')}</p>
      </header>
      {create.isSuccess ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-6" role="status">
          <h2 className="font-semibold">{home('chartCreated')}</h2>
          <p className="mt-2">{create.data.title}</p>
          <Button
            className="mt-5"
            onClick={() => {
              setChart(newChart());
              create.reset();
            }}
          >
            {home('createAnotherChart')}
          </Button>
        </section>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            if (tables.isSuccess && isValidChart(chart) && !create.isPending) create.mutate();
          }}
        >
          {tables.isPending && <p role="status">{t('loadingTables')}</p>}
          {tables.isError && <p role="alert">{tables.error.message}</p>}
          {tables.data?.length === 0 && <p role="status">{t('noTables')}</p>}
          {tables.data && <KpiChartEditor chart={chart} tables={tables.data} onChange={setChart} />}
          {create.isError && <p role="alert">{create.error.message}</p>}
          <Button
            type="submit"
            disabled={!tables.data?.length || !isValidChart(chart) || create.isPending}
          >
            {create.isPending ? t('loading') : home('saveChart')}
          </Button>
        </form>
      )}
    </main>
  );
};
