import { useQuery } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, GripVertical, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { receiveDrag, sheetType } from '@/features/dashboards/lib/workbook-drag';
import { getKpiDashboard } from '@/features/kpis/api/kpi-api';
import { confirmDestructiveAction } from '@/shared/lib/confirm-destructive-action';
import { Button } from '@/shared/ui/atoms/button/button';

import { WorkbookResult } from './WorkbookResult';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

interface Props {
  dashboardId: number;
  title?: string;
  workbook: Workbook;
  serverControls?: ReactNode;
  serverCharts?: ReactNode;
  openSheet: (id: string) => void;
  addWidget: (id: string) => void;
  change: (update: (current: Workbook) => Workbook) => void;
}

export const WorkbookDashboard = ({
  dashboardId,
  title,
  workbook,
  serverControls,
  serverCharts,
  openSheet,
  addWidget,
  change,
}: Props) => {
  const t = useTranslations('localWorkbook');
  const connected = useQuery({
    queryKey: ['kpi-dashboard', dashboardId],
    queryFn: ({ signal }) => getKpiDashboard(dashboardId, signal),
  });
  const [filterColumn, setFilterColumn] = useState('');
  const [filterValue, setFilterValue] = useState('');
  const [filterMode, setFilterMode] = useState<'value' | 'date'>('value');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const hasFilter = Boolean(
    filterColumn && (filterMode === 'value' ? filterValue : dateFrom || dateTo),
  );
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
  const moveWidget = (index: number, offset: number) =>
    change((current) => {
      const next = index + offset;
      const dashboard = [...current.dashboard];
      if (next < 0 || next >= dashboard.length) return current;
      [dashboard[index], dashboard[next]] = [dashboard[next], dashboard[index]];
      return { ...current, dashboard };
    });
  return (
    <div className="nb-workbook-body nb-workbook-dashboard-body nb-workbook-dashboard-body--with-sidebar">
      <aside className="nb-dashboard-sidebar" aria-label={t('dashboardContents')}>
        <div className="nb-dashboard-sidebar-brand">
          <strong dir="auto">{title || t('dashboard')}</strong>
          <span>{t('dashboardContents')}</span>
        </div>
        {serverControls}
        <section>
          <h3>{t('availableSheets')}</h3>
          <ul>
            {workbook.sheets.map((item) => (
              <li key={item.id}>
                <Button
                  type="button"
                  variant="ghost"
                  size="auto"
                  onClick={() => openSheet(item.id)}
                >
                  {item.name || t('untitled')}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-xs"
                  disabled={workbook.dashboard.includes(item.id)}
                  aria-label={t('addSheetNamed', { name: item.name || t('untitled') })}
                  onClick={() => addWidget(item.id)}
                >
                  <Plus size={14} aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h3>{t('dashboardWidgets')}</h3>
          <ul>
            {widgets.map((item) => (
              <li key={item.id}>
                <Button
                  type="button"
                  variant="ghost"
                  size="auto"
                  onClick={() =>
                    document
                      .getElementById(`dashboard-card-${item.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  {item.widgetTitle || item.name || t('untitled')}
                </Button>
              </li>
            ))}
            {connected.data?.charts.map((item) => (
              <li key={`chart-${item.id}`}>
                <Button
                  type="button"
                  variant="ghost"
                  size="auto"
                  onClick={() =>
                    document
                      .getElementById(`dashboard-chart-${item.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  {item.title}
                </Button>
              </li>
            ))}
            {workbook.dashboardNotes.map((note) => (
              <li key={note.id}>
                <Button
                  type="button"
                  variant="ghost"
                  size="auto"
                  onClick={() =>
                    document
                      .getElementById(`dashboard-card-${note.id}`)
                      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                  }
                >
                  {note.title || t('newNote')}
                </Button>
              </li>
            ))}
          </ul>
          {!widgets.length && !connected.data?.charts.length && !workbook.dashboardNotes.length && (
            <p>{t('noDashboardWidgets')}</p>
          )}
        </section>
        <div className="nb-workbook-filter-area">
          <div className="nb-workbook-filter-summary">
            <div>
              <strong>{t('sharedFilters')}</strong>
              <span>
                {hasFilter
                  ? `${filterColumn}: ${filterMode === 'value' ? filterValue : `${dateFrom || '…'} – ${dateTo || '…'}`}`
                  : t('noSharedFilter')}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              aria-expanded={showFilters}
              onClick={() => setShowFilters((value) => !value)}
            >
              <SlidersHorizontal size={15} aria-hidden />
              {showFilters ? t('hideFilters') : t('editFilters')}
            </Button>
          </div>
          {showFilters && (
            <div className="nb-workbook-dashboard-filters">
              <label>
                {t('filterMode')}{' '}
                <select
                  value={filterMode}
                  onChange={(event) => setFilterMode(event.target.value as 'value' | 'date')}
                >
                  <option value="value">{t('filterModeValue')}</option>
                  <option value="date">{t('filterDateRange')}</option>
                </select>
              </label>
              <label>
                {t('filterField')}{' '}
                <input
                  value={filterColumn}
                  onChange={(event) => setFilterColumn(event.target.value)}
                  placeholder={t('filterFieldPlaceholder')}
                />
              </label>
              {filterMode === 'value' ? (
                <label>
                  {t('filterValue')}{' '}
                  <input
                    value={filterValue}
                    onChange={(event) => setFilterValue(event.target.value)}
                  />
                </label>
              ) : (
                <>
                  <label>
                    {t('filterStartDate')}{' '}
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(event) => setDateFrom(event.target.value)}
                    />
                  </label>
                  <label>
                    {t('filterEndDate')}{' '}
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(event) => setDateTo(event.target.value)}
                    />
                  </label>
                </>
              )}
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setFilterColumn('');
                  setFilterValue('');
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                {t('clearFilter')}
              </Button>
            </div>
          )}
        </div>
      </aside>
      <div
        className={[
          'nb-workbook-content',
          'nb-workbook-dashboard',
          widgets.length || workbook.dashboardNotes.length ? '' : 'nb-workbook-dashboard--empty',
        ]
          .filter(Boolean)
          .join(' ')}
        {...receiveDrag(sheetType, addWidget)}
      >
        <div className="nb-workbook-grid">
          {widgets.map((item, index) => (
            <section
              className="nb-workbook-widget"
              key={item.id}
              id={`dashboard-card-${item.id}`}
              onDragStart={(event) => {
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
              <header draggable className="nb-workbook-card-handle">
                <GripVertical size={16} aria-hidden className="nb-workbook-drag-icon" />
                <Button
                  variant="ghost"
                  size="auto"
                  type="button"
                  onClick={() => openSheet(item.id)}
                >
                  {item.widgetTitle || item.name || t('untitled')}
                </Button>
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
                    aria-label={t('moveEarlier')}
                    disabled={index === 0}
                    onClick={() => moveWidget(index, -1)}
                  >
                    <ArrowUp size={15} aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="auto"
                    type="button"
                    aria-label={t('moveLater')}
                    disabled={index === widgets.length - 1}
                    onClick={() => moveWidget(index, 1)}
                  >
                    <ArrowDown size={15} aria-hidden />
                  </Button>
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
              </header>
              <WorkbookResult
                sheet={item}
                sharedFilter={
                  filterColumn && (filterMode === 'value' ? filterValue : dateFrom || dateTo)
                    ? {
                        column: filterColumn,
                        ...(filterMode === 'value'
                          ? { value: filterValue }
                          : { from: dateFrom, to: dateTo }),
                      }
                    : undefined
                }
                onSelectValue={(column, value) => {
                  setFilterColumn(column);
                  setFilterValue(value);
                  setFilterMode('value');
                }}
                refreshSeconds={workbook.refreshSeconds}
              />
            </section>
          ))}
          {workbook.dashboardNotes.map((note) => (
            <section
              className="nb-workbook-widget nb-workbook-note"
              key={note.id}
              id={`dashboard-card-${note.id}`}
              onDragStart={(event) => {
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
              <header draggable className="nb-workbook-card-handle">
                <GripVertical size={16} aria-hidden className="nb-workbook-drag-icon" />
                <input
                  aria-label={t('noteTitle')}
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
              </header>
              <textarea
                aria-label={t('noteText')}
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
