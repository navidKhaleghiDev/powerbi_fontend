import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { useTranslations } from 'use-intl';

import { beginDrag, receiveDrag, sheetType } from '@/features/dashboards/lib/workbook-drag';
import { Button } from '@/shared/ui/atoms/button/button';
import { Typography } from '@/shared/ui/atoms/typography/typography';

import { WorkbookResult } from './WorkbookResult';

import type { Workbook } from '@/features/dashboards/lib/local-workbook';

interface Props {
  workbook: Workbook;
  openSheet: (id: string) => void;
  addWidget: (id: string) => void;
  change: (update: (current: Workbook) => Workbook) => void;
}

export const WorkbookDashboard = ({ workbook, openSheet, addWidget, change }: Props) => {
  const t = useTranslations('localWorkbook');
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
    <div className="nb-workbook-body">
      <aside className="nb-workbook-sidebar" aria-label={t('sheets')}>
        <Typography as="h2" variant={null}>
          {t('sheets')}
        </Typography>
        <p>{t('sheetHelp')}</p>
        {workbook.sheets.map((item) => (
          <Button
            variant="ghost"
            size="auto"
            type="button"
            key={item.id}
            disabled={workbook.dashboard.includes(item.id)}
            draggable={!workbook.dashboard.includes(item.id)}
            onDragStart={(event) => beginDrag(event, sheetType, item.id)}
            onClick={() => addWidget(item.id)}
          >
            <Plus size={15} aria-hidden />
            {item.name || t('untitled')}
          </Button>
        ))}
      </aside>
      <div
        className="nb-workbook-content nb-workbook-dashboard"
        {...receiveDrag(sheetType, addWidget)}
      >
        <div className="nb-workbook-sheet-heading">
          <Typography as="h2" variant={null}>
            {t('dashboard')}
          </Typography>
        </div>
        <div className="nb-workbook-grid">
          {widgets.map((item, index) => (
            <section
              className="nb-workbook-widget"
              key={item.id}
              aria-label={item.widgetTitle || item.name || t('untitled')}
            >
              <header>
                <Button
                  variant="ghost"
                  size="auto"
                  type="button"
                  onClick={() => openSheet(item.id)}
                >
                  {item.widgetTitle || item.name || t('untitled')}
                </Button>
                <div>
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
                    onClick={() =>
                      change((current) => ({
                        ...current,
                        dashboard: current.dashboard.filter((id) => id !== item.id),
                      }))
                    }
                  >
                    <X size={15} aria-hidden />
                  </Button>
                </div>
              </header>
              <WorkbookResult sheet={item} />
            </section>
          ))}
        </div>
        {!widgets.length && <div className="nb-workbook-empty">{t('dropSheets')}</div>}
      </div>
    </div>
  );
};
