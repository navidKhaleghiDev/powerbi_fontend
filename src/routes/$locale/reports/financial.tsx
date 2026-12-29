import { createFileRoute } from '@tanstack/react-router';

import { financialTemplates } from '@/features/dashboards/lib/financial-templates';
import { FinancialDashboardsPage } from '@/features/dashboards/pages/FinancialDashboardsPage';

export const Route = createFileRoute('/$locale/reports/financial')({
  validateSearch: (search: Record<string, unknown>): { template?: string } => ({
    template:
      typeof search.template === 'string' &&
      financialTemplates.some((template) => template.id === search.template)
        ? search.template
        : undefined,
  }),
  component: FinancialDashboardsPage,
});
