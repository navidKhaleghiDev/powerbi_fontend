import { useMatches } from '@tanstack/react-router';

import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

interface Props {
  children: React.ReactNode;
}

export function MainLayout({ children }: Props) {
  const matches = useMatches();
  const financialWorkspace = matches.some(
    (match) => match.routeId === '/$locale/reports/financial',
  );

  const fullscreen = matches.some((match) =>
    [
      '/$locale/login',
      '/$locale/kpi/new',
      '/$locale/cdc-connections/new',
      '/$locale/cdc-connections/$connectorName/',
      '/$locale/cdc-connections/$connectorName/consumer',
      '/$locale/dashboard/builder',
      '/$locale/datasource/semantic-layer',
      '/$locale/datasource/mart',
      '/$locale/reports/dashboard/new',
      '/$locale/reports/sheet/$sheetId',
      '/$locale/reports/dashboard/$dashboardId',
      '/$locale/reports/sheet/new',
    ].includes(match.routeId),
  );

  return (
    <div
      className={`flex h-dvh w-full overflow-hidden ${financialWorkspace ? 'max-[760px]:[&>aside]:hidden max-[760px]:[&>div>header]:hidden' : ''}`}
    >
      {!fullscreen && <Sidebar />}

      <div className="flex min-w-0 flex-1 flex-col">
        {!fullscreen && <Navbar />}

        <main
          id="workspace-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-auto bg-[#f5f8fc]"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
