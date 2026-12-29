import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MeasuringStrategy,
  PointerSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
  type DragMoveEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import { useRef, useState, type ReactNode } from 'react';
import { useFormContext } from 'react-hook-form';
import { useLocale, useTranslations } from 'use-intl';

import { builderDropLayout, readBuilderDragItem } from '../lib/dashboard-builder-drag';
import { BuilderDragPreviewContext } from '../lib/dashboard-builder-drag-context';
import { useDashboardBuilderItems } from '../lib/use-dashboard-builder-items';

import type { BuilderItemType, DashboardBuilderValues } from '../lib/dashboard-builder-form';
import type { DashboardLayout } from '../lib/dashboard-layout';

interface PropsType {
  children: ReactNode;
  disabled: boolean;
}

export function DashboardBuilderDrag({ children, disabled }: PropsType) {
  const [preview, setPreview] = useState<{
    type: BuilderItemType;
    layout: DashboardLayout;
    keyboard: boolean;
  } | null>(null);
  const [activeTitle, setActiveTitle] = useState<string | null>(null);
  const initial = useRef<DashboardLayout | null>(null);
  const { getValues } = useFormContext<DashboardBuilderValues>();
  const locale = useLocale();
  const t = useTranslations('dashboardBuilder');
  const { addItems, changeLayout } = useDashboardBuilderItems();

  const keyboardCoordinates: KeyboardCoordinateGetter = (
    event,
    { context, currentCoordinates },
  ) => {
    const item = readBuilderDragItem(context.active?.data.current);
    if (!item || !event.code.startsWith('Arrow')) return;
    const node = document.querySelector(`[data-builder-grid="${item.type}"]`);
    const rect = node?.getBoundingClientRect();
    if (!rect) return;
    event.preventDefault();
    if (
      item.source === 'library' &&
      (currentCoordinates.x < rect.left ||
        currentCoordinates.x > rect.right ||
        currentCoordinates.y < rect.top ||
        currentCoordinates.y > rect.bottom)
    ) {
      return {
        x: locale === 'fa' ? rect.right - rect.width / 8 : rect.left + rect.width / 8,
        y: rect.top + 30,
      };
    }
    return {
      x:
        currentCoordinates.x +
        (event.code === 'ArrowRight'
          ? (rect.width + 12) / 4
          : event.code === 'ArrowLeft'
            ? -(rect.width + 12) / 4
            : 0),
      y:
        currentCoordinates.y +
        (event.code === 'ArrowDown' ? 60 : event.code === 'ArrowUp' ? -60 : 0),
    };
  };
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );

  function start(event: DragStartEvent) {
    const item = readBuilderDragItem(event.active.data.current);
    if (disabled || !item) return;
    initial.current = getValues(item.type === 'chart' ? 'gridLayout' : 'indicatorLayout');
    setActiveTitle(item.title);
  }

  function candidate(event: DragMoveEvent) {
    const item = readBuilderDragItem(event.active.data.current);
    if (disabled || !item || !initial.current || event.over?.id !== `grid:${item.type}`)
      return null;
    const grid = document.querySelector(`[data-builder-grid="${item.type}"]`);
    const rect = grid?.getBoundingClientRect();
    const dragRect = event.active.rect.current.initial;
    if (!rect || !dragRect) return null;
    const step = (rect.width + 12) / 4;
    const existing = initial.current.items.find(
      (entry) => entry.type === item.type && entry.id === item.id,
    );
    const center = dragRect.left + dragRect.width / 2 + event.delta.x;
    const x =
      item.source === 'canvas' && existing
        ? existing.x + Math.round((event.delta.x * (locale === 'fa' ? -1 : 1)) / step)
        : Math.floor((locale === 'fa' ? rect.right - center : center - rect.left) / step);
    const y =
      item.source === 'canvas' && existing
        ? existing.y + Math.round(event.delta.y / 60)
        : Math.floor((dragRect.top + dragRect.height / 2 + event.delta.y - rect.top) / 60);
    return {
      type: item.type,
      layout: builderDropLayout(initial.current, item, { x, y }),
      keyboard: event.activatorEvent.type === 'keydown',
    };
  }

  function cancel() {
    initial.current = null;
    setPreview(null);
    setActiveTitle(null);
  }

  return (
    <DndContext
      sensors={sensors}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      collisionDetection={(args) =>
        args.pointerCoordinates ? pointerWithin(args) : rectIntersection(args)
      }
      accessibility={{
        screenReaderInstructions: { draggable: t('dragInstructions') },
        announcements: {
          onDragStart: () => t('dragStarted'),
          onDragEnd: ({ active, over }) => {
            const item = readBuilderDragItem(active.data.current);
            return t(item && over?.id === `grid:${item.type}` ? 'dragEnded' : 'dragCancelled');
          },
          onDragCancel: () => t('dragCancelled'),
          onDragOver: () => undefined,
        },
      }}
      onDragStart={start}
      onDragMove={(event) => setPreview(candidate(event))}
      onDragOver={(event) => setPreview(candidate(event))}
      onDragCancel={cancel}
      onDragEnd={(event) => {
        const next = candidate(event);
        const item = readBuilderDragItem(event.active.data.current);
        if (next && item) {
          if (item.source === 'library') addItems(item.type, [item.id]);
          changeLayout(item.type, next.layout);
        }
        cancel();
      }}
    >
      <BuilderDragPreviewContext value={preview}>{children}</BuilderDragPreviewContext>
      <DragOverlay dropAnimation={null}>
        {activeTitle !== null ? (
          <div className="max-w-72 rounded-md border border-border-info bg-surface-default p-3 text-sm text-text-primary shadow-md">
            {activeTitle}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
