import { Outlet } from '@tanstack/react-router';

import { KpiCreateProvider } from '@/features/kpis/context/KpiCreateProvider';

export function KpiCreateLayout() {
  return (
    <KpiCreateProvider>
      <Outlet />
    </KpiCreateProvider>
  );
}
