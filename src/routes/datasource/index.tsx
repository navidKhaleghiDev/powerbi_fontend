import { createFileRoute } from '@tanstack/react-router';

import { DataSourceLandingPage } from '@/features/dashboards/pages/DataSourceLandingPage';

export const Route = createFileRoute('/datasource/')({
  component: DataSourceLandingPage,
});
