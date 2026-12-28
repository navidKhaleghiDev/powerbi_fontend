import { useRef } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import {
  resizeLayoutFromEdges,
  type DashboardLayout,
  type DashboardLayoutItem,
  type DashboardResizeEdges,
} from '../lib/dashboard-layout';

type ResizeDirection = keyof typeof directionClasses;

const directionClasses = {
  n: 'inset-x-3 top-0 h-2 cursor-n-resize!',
  s: 'inset-x-3 bottom-0 h-2 cursor-s-resize!',
  e: 'inset-y-3 right-0 w-2 cursor-e-resize!',
  w: 'inset-y-3 left-0 w-2 cursor-w-resize!',
  ne: 'top-0 right-0 size-3 cursor-ne-resize!',
  nw: 'top-0 left-0 size-3 cursor-nw-resize!',
  se: 'bottom-0 right-0 size-3 cursor-se-resize!',
  sw: 'bottom-0 left-0 size-3 cursor-sw-resize!',
};

interface Props {
  direction: ResizeDirection;
  item: DashboardLayoutItem;
  layout: DashboardLayout;
  onChange: (layout: DashboardLayout, animate?: boolean) => void;
}

export function DashboardResizeHandle({ direction, item, layout, onChange }: Props) {
  const start = useRef<{
    x: number;
    y: number;
    column: number;
    layout: DashboardLayout;
    item: DashboardLayoutItem;
  } | null>(null);
  const locale = useLocale();
  const t = useTranslations('dashboardBuilder');
  const rtl = locale === 'fa';
  const edges: DashboardResizeEdges = {
    horizontal: direction.includes('e')
      ? rtl
        ? 'start'
        : 'end'
      : direction.includes('w')
        ? rtl
          ? 'end'
          : 'start'
        : undefined,
    vertical: direction.includes('n') ? 'top' : direction.includes('s') ? 'bottom' : undefined,
  };

  return (
    <button
      type="button"
      data-dashboard-resize={direction}
      tabIndex={direction === (rtl ? 'sw' : 'se') ? 0 : -1}
      className={`absolute z-20 touch-pan-y border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand ${directionClasses[direction]}`}
      aria-label={t('resizeFromEdge', { edge: t(`resizeEdges.${direction}`) })}
      onPointerDown={(event) => {
        if (
          !event.isPrimary ||
          event.button !== 0 ||
          event.pointerType === 'touch' ||
          start.current
        )
          return;
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.focus({ preventScroll: true });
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
        const dx = Math.round(((event.clientX - initial.x) * (rtl ? -1 : 1)) / initial.column);
        const dy = Math.round((event.clientY - initial.y) / 60);
        onChange(resizeLayoutFromEdges(initial.layout, initial.item, edges, dx, dy), false);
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
          event.preventDefault();
          event.stopPropagation();
          onChange(start.current.layout, false);
          start.current = null;
          return;
        }
        const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
        if (dx || dy) {
          event.preventDefault();
          event.stopPropagation();
          onChange(resizeLayoutFromEdges(layout, item, edges, dx * (rtl ? -1 : 1), dy), false);
        }
      }}
    />
  );
}
