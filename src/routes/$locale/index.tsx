import { createFileRoute } from '@tanstack/react-router';

import { OverviewPage } from '@/features/dashboards/pages/OverviewPage';

export const Route = createFileRoute('/$locale/')({ component: OverviewPage });
