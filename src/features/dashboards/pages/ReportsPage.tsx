import { useSearch } from '@tanstack/react-router';

import { LocalWorkbookPage } from '@/features/dashboards/pages/LocalWorkbookPage';

export const ReportsPage = () => {
  const { tab } = useSearch({ from: '/$locale/reports/' });
  return (
    <LocalWorkbookPage
      initialView="reports"
      reportsTab={tab === 'sheets' ? 'sheets' : 'dashboards'}
    />
  );
};
