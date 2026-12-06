import { createFileRoute } from '@tanstack/react-router';

import { DatasetsLandingPage } from '@/features/datasets/pages/DatasetsLandingPage';

export const Route = createFileRoute('/$locale/datasets')({
  component: DatasetsLandingPage,
});
