import { GripVertical, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { receiveDrag, sheetType } from '@/features/dashboards/lib/workbook-drag';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

interface Props {
  workbook: Workbook;
  serverControls?: ReactNode;
  serverCharts?: ReactNode;
  editing?: boolean;
  openSheet: (id: string) => void;
  addWidget: (id: string) => void;
  change: (update: (current: Workbook) => Workbook) => void;
}

export const WorkbookDashboard = ({
  workbook,
  serverControls,
  serverCharts,
  editing = false,
  openSheet,
  addWidget,
  change,
}: Props) => {
  const t = useTranslations('localWorkbook');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const resize = (id: string, key: 'width' | 'height', value: number) =>
    change((current) => ({
      ...current,
      dashboardCards: {
        ...current.dashboardCards,
        [id]: {
          width: current.dashboardCards[id]?.width ?? 2,
          height: current.dashboardCards[id]?.height ?? 1,
          [key]: value,
        },
      },
    }));
  const widgets = workbook.dashboard.flatMap((id) => {
    const item = workbook.sheets.find((candidate) => candidate.id === id);
    return item ? [item] : [];
  });
  const hasDashboardContent =
    widgets.length > 0 || workbook.dashboardNotes.length > 0 || !!serverCharts;
  return (
    <div
      className={[
        'nb-workbook-body',
        'nb-workbook-dashboard-body',
        editing ? 'nb-workbook-dashboard-body--with-sidebar' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {editing && (
        <aside className="nb-dashboard-sidebar" aria-label={t('dashboardContents')}>
          <div className="nb-dashboard-sidebar-brand">
            <strong>{t('componentLibrary')}</strong>
            <span>{t('sheetHelp')}</span>
          </div>
          {serverControls}
        </aside>
      )}
      <div
        className={[
          'nb-workbook-content',
          'nb-workbook-dashboard',
          hasDashboardContent ? '' : 'nb-workbook-dashboard--empty',
        ]
          .filter(Boolean)
          .join(' ')}
        {...(editing ? receiveDrag(sheetType, addWidget) : {})}
      >
        <div className="nb-workbook-grid">
          {widgets.map((item) => (
            <section
              className="nb-workbook-widget"
              key={item.id}
              id={`dashboard-card-${item.id}`}
              onDragStart={(event) => {
                if (!editing) return;
                setDraggedId(item.id);
                event.dataTransfer.setData('text/plain', item.id);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const from = draggedId;
                if (!from || from === item.id) return;
                change((current) => {
                  const dashboard = current.dashboard.filter((id) => id !== from);
                  dashboard.splice(dashboard.indexOf(item.id), 0, from);
                  return { ...current, dashboard };
                });
                setDraggedId(null);
              }}
              style={{
                gridColumn: `span ${workbook.dashboardCards[item.id]?.width ?? 2}`,
                minHeight: `${(workbook.dashboardCards[item.id]?.height ?? 1) * 15}rem`,
              }}
              aria-label={item.widgetTitle || item.name || t('untitled')}
            >
              <header draggable={editing} className="nb-workbook-card-handle">
                {editing && (
                  <GripVertical size={16} aria-hidden className="nb-workbook-drag-icon" />
                )}
                <Button
                  variant="ghost"
                  size="auto"
                  type="button"
                  onClick={() => openSheet(item.id)}
                >
                  {item.widgetTitle || item.name || t('untitled')}
                </Button>
                {editing && (
                  <div>
                    <select
                      aria-label={t('cardWidth')}
                      value={workbook.dashboardCards[item.id]?.width ?? 2}
                      onChange={(event) => resize(item.id, 'width', Number(event.target.value))}
                    >
                      {[1, 2, 3, 4].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t('cardHeight')}
                      value={workbook.dashboardCards[item.id]?.height ?? 1}
                      onChange={(event) => resize(item.id, 'height', Number(event.target.value))}
                    >
                      {[1, 2, 3, 4].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                    <Button
                      variant="ghost"
                      size="auto"
                      type="button"
                      aria-label={t('removeNamed', {
                        name: item.widgetTitle || item.name || t('untitled'),
                      })}
                      onClick={() => {
                        if (
                          !confirmDestructiveAction(
                            t('removeDashboardWidgetConfirm', {
                              name: item.widgetTitle || item.name || t('untitled'),
                            }),
                          )
                        )
                          return;
                        change((current) => ({
                          ...current,
                          dashboard: current.dashboard.filter((id) => id !== item.id),
                        }));
                      }}
                    >
                      <Trash2 size={15} aria-hidden />
                    </Button>
                  </div>
                )}
              </header>
              <WorkbookResult sheet={item} refreshSeconds={workbook.refreshSeconds} />
            </section>
          ))}
          {workbook.dashboardNotes.map((note) => (
            <section
              className="nb-workbook-widget nb-workbook-note"
              key={note.id}
              id={`dashboard-card-${note.id}`}
              onDragStart={(event) => {
                if (!editing) return;
                setDraggedId(note.id);
                event.dataTransfer.setData('text/plain', note.id);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                if (!draggedId || draggedId === note.id) return;
                change((current) => {
                  const moved = current.dashboardNotes.find(({ id }) => id === draggedId);
                  if (!moved) return current;
                  const notes = current.dashboardNotes.filter(({ id }) => id !== draggedId);
                  notes.splice(
                    notes.findIndex(({ id }) => id === note.id),
                    0,
                    moved,
                  );
                  return { ...current, dashboardNotes: notes };
                });
                setDraggedId(null);
              }}
              style={{
                gridColumn: `span ${workbook.dashboardCards[note.id]?.width ?? 2}`,
                minHeight: `${(workbook.dashboardCards[note.id]?.height ?? 1) * 15}rem`,
              }}
            >
              <header draggable={editing} className="nb-workbook-card-handle">
                {editing && (
                  <GripVertical size={16} aria-hidden className="nb-workbook-drag-icon" />
                )}
                <input
                  aria-label={t('noteTitle')}
                  readOnly={!editing}
                  value={note.title}
                  onChange={(event) =>
                    change((current) => ({
                      ...current,
                      dashboardNotes: current.dashboardNotes.map((item) =>
                        item.id === note.id ? { ...item, title: event.target.value } : item,
                      ),
                    }))
                  }
                />
                {editing && (
                  <div>
                    <select
                      aria-label={t('cardWidth')}
                      value={workbook.dashboardCards[note.id]?.width ?? 2}
                      onChange={(event) => resize(note.id, 'width', Number(event.target.value))}
                    >
                      {[1, 2, 3, 4].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label={t('cardHeight')}
                      value={workbook.dashboardCards[note.id]?.height ?? 1}
                      onChange={(event) => resize(note.id, 'height', Number(event.target.value))}
                    >
                      {[1, 2, 3, 4].map((value) => (
                        <option key={value} value={value}>
                          {value}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      aria-label={t('removeNote')}
                      onClick={() =>
                        change((current) => ({
                          ...current,
                          dashboardNotes: current.dashboardNotes.filter(
                            (item) => item.id !== note.id,
                          ),
                        }))
                      }
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                )}
              </header>
              <textarea
                aria-label={t('noteText')}
                readOnly={!editing}
                value={note.text}
                onChange={(event) =>
                  change((current) => ({
                    ...current,
                    dashboardNotes: current.dashboardNotes.map((item) =>
                      item.id === note.id ? { ...item, text: event.target.value } : item,
                    ),
                  }))
                }
              />
            </section>
          ))}
        </div>
        {serverCharts}
      </div>
    </div>
  );
};
