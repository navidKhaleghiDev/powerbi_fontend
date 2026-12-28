import { createFileRoute } from '@tanstack/react-router';

import { DashboardViewPage } from '@/features/dashboards/pages/DashboardViewPage';

export const Route = createFileRoute('/$locale/datasource/mart/')({
  component: () => <DashboardViewPage initialView="source" />,
});
