import { createFileRoute } from '@tanstack/react-router';

import { DashboardViewPage } from '@/features/dashboards/pages/DashboardViewPage';

export const Route = createFileRoute('/$locale/datasource/semantic-layer/')({
  component: () => <DashboardViewPage initialView="semantic" />,
});
