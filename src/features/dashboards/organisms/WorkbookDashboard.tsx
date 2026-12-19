import { GripVertical, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { WorkbookResult } from '@/features/charts/organisms/WorkbookResult';
import { receiveDrag, sheetType } from '@/features/dashboards/lib/workbook-drag';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

const widgetClassName = `
  nb-workbook-widget grid min-w-0 grid-rows-[auto_minmax(13rem,1fr)] rounded-xl border border-[#d5e0ee] bg-white p-[0.8rem] shadow-[0_3px_14px_rgb(30_54_94/5%)] hover:border-[#9cbce6]
`;

const noteClassName = `
  nb-workbook-widget nb-workbook-note grid min-w-0 grid-rows-[auto_minmax(13rem,1fr)] rounded-xl border border-[#d5e0ee] bg-white p-[0.8rem] shadow-[0_3px_14px_rgb(30_54_94/5%)] hover:border-[#9cbce6] [&_input]:rounded-[0.25rem] [&_input]:border [&_input]:border-(--nb-border) [&_input]:bg-white [&_input]:px-2 [&_input]:py-[0.3rem] [&_input]:text-[color:var(--nb-text)] [&_textarea]:h-full [&_textarea]:min-h-40 [&_textarea]:w-full [&_textarea]:resize-none [&_textarea]:rounded-[0.25rem] [&_textarea]:border [&_textarea]:border-(--nb-border) [&_textarea]:bg-white [&_textarea]:px-2 [&_textarea]:py-[0.3rem] [&_textarea]:leading-[1.7] [&_textarea]:text-[color:var(--nb-text)]
`;

const handleClassName = `
  flex cursor-grab flex-wrap items-center justify-between gap-1 pb-[0.35rem] active:cursor-grabbing [&>button]:font-[650] [&_select]:w-[2.8rem] [&_select]:border [&_select]:border-(--nb-border) [&_select]:bg-white [&_select]:text-[color:var(--nb-text)]
`;

interface Props {
  workbook: Workbook;
  serverControls?: ReactNode;
  serverCharts?: ReactNode;
  editing?: boolean;
  openSheet: (id: string) => void;
  addWidget: (id: string) => void;
  change: (update: (current: Workbook) => Workbook) => void;
}

export function WorkbookDashboard({
  workbook,
  serverControls,
  serverCharts,
  editing = false,
  openSheet,
  addWidget,
  change,
}: Props) {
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
        'nb-workbook-body grid min-h-0 flex-1',
        'nb-workbook-dashboard-body grid-cols-[minmax(0,1fr)] [.workspace-editor-shell_&]:min-h-full [.workspace-editor-shell_&]:bg-[#f5f8fc]',
        editing
          ? 'nb-workbook-dashboard-body--with-sidebar grid-cols-[clamp(15rem,19vw,19rem)_minmax(0,1fr)] max-[760px]:grid-cols-1'
          : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {editing && (
        <aside
          className="nb-dashboard-sidebar sticky top-0 h-full max-h-full min-w-0 self-start overflow-y-auto border-e border-[#dce4f0] bg-[#f7f9fd] px-3 py-4 max-[760px]:static max-[760px]:h-auto max-[760px]:max-h-52 max-[760px]:border-e-0 max-[760px]:border-b"
          aria-label={t('dashboardContents')}
        >
          <div className="nb-dashboard-sidebar-brand grid gap-[0.2rem] border-b border-[#dce4f0] px-[0.6rem] pt-[0.2rem] pb-4 max-[760px]:hidden [&>span]:text-[0.78rem] [&>span]:text-[#62738e] [&>strong]:truncate [&>strong]:text-[0.9rem] [&>strong]:text-[#244f8f]">
            <strong>{t('componentLibrary')}</strong>
            <span>{t('sheetHelp')}</span>
          </div>
          {serverControls}
        </aside>
      )}
      <div
        className={[
          'nb-workbook-content min-w-0',
          'nb-workbook-dashboard block',
          hasDashboardContent
            ? ''
            : 'nb-workbook-dashboard--empty [grid-template-rows:auto_auto_auto_auto] content-start gap-4',
        ]
          .filter(Boolean)
          .join(' ')}
        {...(editing ? receiveDrag(sheetType, addWidget) : {})}
      >
        <div className="nb-workbook-grid grid grid-cols-4 gap-[0.85rem] max-[900px]:grid-cols-2 max-[900px]:[&>*]:col-span-2!">
          {widgets.map((item) => (
            <section
              className={widgetClassName}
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
              <header draggable={editing} className={handleClassName}>
                {editing && (
                  <GripVertical size={16} aria-hidden className="flex-none text-[#94a3b8]" />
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
              className={noteClassName}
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
              <header draggable={editing} className={handleClassName}>
                {editing && (
                  <GripVertical size={16} aria-hidden className="flex-none text-[#94a3b8]" />
                )}
                <Input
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
}
