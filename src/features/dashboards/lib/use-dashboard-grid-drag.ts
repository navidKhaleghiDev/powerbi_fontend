import { useRef, useState } from 'react';

import { moveLayout, type DashboardLayout, type DashboardLayoutItem } from './dashboard-layout';

import type { DragMoveEvent, DragStartEvent, KeyboardCoordinateGetter } from '@dnd-kit/core';

export function layoutItemKey(item: Pick<DashboardLayoutItem, 'type' | 'id'>) {
  return `${item.type}:${item.id}`;
}

export function useDashboardGridDrag(
  layout: DashboardLayout,
  onChange?: (next: DashboardLayout) => void,
) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<DashboardLayout | null>(null);
  const [active, setActive] = useState<{
    key: string;
    width: number;
    height: number;
    title: string;
    keyboard: boolean;
  } | null>(null);

  function columnStep() {
    return ((gridRef.current?.clientWidth ?? 400) + 12) / 4;
  }
  function candidate(event: DragMoveEvent) {
    const item = layout.items.find((entry) => layoutItemKey(entry) === event.active.id);
    if (!item) return layout;
    const direction =
      gridRef.current && getComputedStyle(gridRef.current).direction === 'rtl' ? -1 : 1;
    return moveLayout(layout, {
      ...item,
      x: item.x + Math.round((event.delta.x * direction) / columnStep()),
      y: Math.max(0, item.y + Math.round(event.delta.y / 60)),
    });
  }
  const keyboardCoordinates: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
    const dx =
      event.code === 'ArrowRight' ? columnStep() : event.code === 'ArrowLeft' ? -columnStep() : 0;
    const dy = event.code === 'ArrowDown' ? 60 : event.code === 'ArrowUp' ? -60 : 0;
    if (dx || dy) {
      event.preventDefault();
      return { x: currentCoordinates.x + dx, y: currentCoordinates.y + dy };
    }
  };
  function start(event: DragStartEvent) {
    const rect = event.active.rect.current.initial;
    const node = gridRef.current?.querySelector(
      `[data-dashboard-key="${String(event.active.id)}"]`,
    );
    setActive({
      key: String(event.active.id),
      width: rect?.width ?? 200,
      height: rect?.height ?? 200,
      title: node?.querySelector('h3')?.textContent ?? '',
      keyboard: event.activatorEvent.type === 'keydown',
    });
  }
  function cancel() {
    setPreview(null);
    setActive(null);
  }
  function move(event: DragMoveEvent) {
    setPreview(candidate(event));
  }
  function end(event: DragMoveEvent) {
    onChange?.(candidate(event));
    cancel();
  }
  return { gridRef, active, preview, keyboardCoordinates, start, cancel, move, end };
}
