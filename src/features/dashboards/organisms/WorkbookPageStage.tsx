import { useNavigate } from '@tanstack/react-router';
import { useLocale } from 'use-intl';

import { DashboardOverview } from '@/features/dashboards/organisms/DashboardOverview';
import { SavedDashboardPanel } from '@/features/dashboards/organisms/SavedDashboardPanel';
import { WorkbookDashboard } from '@/features/dashboards/organisms/WorkbookDashboard';
import { WorkbookSemanticLayer } from '@/features/dashboards/organisms/WorkbookSemanticLayer';
import { WorkbookSource } from '@/features/dashboards/organisms/WorkbookSource';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';
import type { KpiDashboard } from '@/features/kpis/api/kpi-api';

interface WorkbookPageStageProps {
  view: string;
  reportsTab: 'dashboards' | 'sheets';
  martId?: string;
  semanticModelId?: number;
  chartOpenError: string;
  savedDashboard?: Pick<KpiDashboard, 'id' | 'title' | 'description'>;
  activeDashboardWorkbook: Workbook;
  dashboardEditing: boolean;
  changeDashboard: (id: number, update: (current: Workbook) => Workbook) => void;
  openSheet: (id: string) => void;
}

export function WorkbookPageStage({
  view,
  reportsTab,
  martId,
  semanticModelId,
  chartOpenError,
  savedDashboard,
  activeDashboardWorkbook,
  dashboardEditing,
  changeDashboard,
  openSheet,
}: WorkbookPageStageProps) {
  const navigate = useNavigate();
  const locale = useLocale();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {view === 'source' && (
        <WorkbookSource
          martId={martId}
          onSelectMart={(id) =>
            void navigate({
              to: '/$locale/datasource/mart/$martId',
              params: { locale, martId: id },
            })
          }
          onCreateNew={() =>
            void navigate({
              to: '/$locale/datasource/mart',
              params: { locale },
            })
          }
        />
      )}

      {view === 'semantic' && (
        <WorkbookSemanticLayer
          modelId={semanticModelId}
          onSelectModel={(id) =>
            void navigate({
              to: '/$locale/datasource/semantic-layer/$semanticModelId',
              params: {
                locale,
                semanticModelId: String(id),
              },
            })
          }
          onCreateNew={() =>
            void navigate({
              to: '/$locale/datasource/semantic-layer',
              params: { locale },
            })
          }
        />
      )}

      {(view === 'dashboard' || view === 'reports') && (
        <DashboardOverview
          mode={view === 'reports' ? 'reports' : 'overview'}
          initialTab={reportsTab}
          onOpen={(id) =>
            void navigate({
              to: '/$locale/reports/dashboard/$dashboardId',
              params: {
                locale,
                dashboardId: String(id),
              },
            })
          }
          onOpenChart={(id) =>
            void navigate({
              to: '/$locale/reports/sheet/$sheetId',
              params: {
                locale,
                sheetId: String(id),
              },
            })
          }
          chartOpenError={chartOpenError}
          onCreateSheet={() =>
            void navigate({
              to: '/$locale/reports/sheet/new',
              params: { locale },
            })
          }
          onOpenSemanticLayer={() =>
            void navigate({
              to: '/$locale/datasource/semantic-layer',
              params: { locale },
            })
          }
          onOpenMarts={() =>
            void navigate({
              to: '/$locale/datasource/mart',
              params: { locale },
            })
          }
        />
      )}

      {savedDashboard && (
        <WorkbookDashboard
          key={savedDashboard.id}
          workbook={activeDashboardWorkbook}
          serverControls={
            <SavedDashboardPanel
              mode="controls"
              editing={dashboardEditing}
              onCreateSheet={() =>
                void navigate({
                  to: '/$locale/reports/sheet/new',
                  params: { locale },
                })
              }
              selectedId={savedDashboard.id}
              layout={activeDashboardWorkbook}
              change={(update) => changeDashboard(savedDashboard.id, update)}
            />
          }
          serverCharts={
            <SavedDashboardPanel
              mode="charts"
              editing={dashboardEditing}
              onCreateSheet={
                dashboardEditing
                  ? () =>
                      void navigate({
                        to: '/$locale/reports/sheet/new',
                        params: { locale },
                      })
                  : undefined
              }
              selectedId={savedDashboard.id}
              layout={activeDashboardWorkbook}
              change={(update) => changeDashboard(savedDashboard.id, update)}
            />
          }
          openSheet={openSheet}
          editing={dashboardEditing}
          addWidget={(id) =>
            changeDashboard(savedDashboard.id, (current) =>
              current.dashboard.includes(id)
                ? current
                : {
                    ...current,
                    dashboard: [...current.dashboard, id],
                  },
            )
          }
          change={(update) => changeDashboard(savedDashboard.id, update)}
        />
      )}
    </div>
  );
}
