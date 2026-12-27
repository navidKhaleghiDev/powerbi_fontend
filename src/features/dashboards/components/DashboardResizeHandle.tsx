import { MoveDiagonal2 } from 'lucide-react';
import { useRef } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  resizeLayout,
  type DashboardLayout,
  type DashboardLayoutItem,
} from '../lib/dashboard-layout';

interface Props {
  item: DashboardLayoutItem;
  layout: DashboardLayout;
  onChange: (layout: DashboardLayout, animate?: boolean) => void;
}
export function DashboardResizeHandle({ item, layout, onChange }: Props) {
  const locale = useLocale();
  const t = useTranslations('dashboardBuilder');
  const start = useRef<{
    x: number;
    y: number;
    column: number;
    layout: DashboardLayout;
    item: DashboardLayoutItem;
  } | null>(null);
  function resized(base: DashboardLayout, original: DashboardLayoutItem, dx: number, dy: number) {
    return resizeLayout(base, {
      ...original,
      w: Math.max(1, Math.min(4 - original.x, original.w + dx)),
      h: Math.max(2, Math.min(16, original.h + dy)),
    });
  }
  return (
    <button
      type="button"
      className="inline-flex size-8 shrink-0 cursor-nwse-resize touch-none items-center justify-center rounded p-1 text-icon-secondary hover:bg-surface-neutral-hover focus-visible:outline-2 focus-visible:outline-offset-2"
      aria-label={t('resizeItem')}
      title={t('resizeItem')}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || start.current) return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        const grid = event.currentTarget.closest('[data-dashboard-grid]');
        start.current = {
          x: event.clientX,
          y: event.clientY,
          column: ((grid?.clientWidth ?? 400) + 12) / 4,
          layout,
          item,
        };
      }}
      onPointerMove={(event) => {
        const initial = start.current;
        if (!initial) return;
        const dx = Math.round(
          ((event.clientX - initial.x) * (locale === 'fa' ? -1 : 1)) / initial.column,
        );
        const dy = Math.round((event.clientY - initial.y) / 60);
        onChange(resized(initial.layout, initial.item, dx, dy), false);
      }}
      onPointerUp={() => {
        start.current = null;
      }}
      onPointerCancel={() => {
        if (start.current) onChange(start.current.layout, false);
        start.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && start.current) {
          onChange(start.current.layout, false);
          start.current = null;
          return;
        }
        const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (dx || dy) {
          event.preventDefault();
          event.stopPropagation();
          onChange(resized(layout, item, dx * (locale === 'fa' ? -1 : 1), dy), false);
        }
      }}
    >
      <MoveDiagonal2 size={16} aria-hidden />
    </button>
  );
}
