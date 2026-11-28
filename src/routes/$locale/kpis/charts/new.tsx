import { createFileRoute } from '@tanstack/react-router';

import { CreateKpiChartPage } from '@/features/kpis/pages/CreateKpiChartPage';

export const Route = createFileRoute('/$locale/kpis/charts/new')({ component: CreateKpiChartPage });
