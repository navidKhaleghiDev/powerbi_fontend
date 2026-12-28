import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { GripVertical } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { DashboardResizeHandle } from './DashboardResizeHandle';
import { layoutItemKey, useDashboardGridDrag } from '../lib/use-dashboard-grid-drag';

import type { DashboardLayout, DashboardLayoutItem } from '../lib/dashboard-layout';

const resizeDirections = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;

const Context = createContext<{
  layout: DashboardLayout;
  change?: (layout: DashboardLayout, animate?: boolean) => void;
  animate?: boolean;
  dragging?: string;
}>({ layout: { version: 1, columns: 4, items: [] } });
interface PropsType {
  layout: DashboardLayout;
  onChange?: (layout: DashboardLayout) => void;
  children: ReactNode;
}

function subscribeGridViewport(onChange: () => void) {
  const media = window.matchMedia('(min-width: 640px)');
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

function isDesktopGrid() {
  return window.matchMedia('(min-width: 640px)').matches;
}

export function DashboardGrid({ layout, onChange, children }: PropsType) {
  const [animate, setAnimate] = useState(true);
  const desktop = useSyncExternalStore(subscribeGridViewport, isDesktopGrid);
  const reducedMotion = useReducedMotion();
  const t = useTranslations('dashboardBuilder');
  const { gridRef, active, preview, keyboardCoordinates, start, cancel, move, end } =
    useDashboardGridDrag(layout, onChange);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardCoordinates }),
  );
  function change(next: DashboardLayout, animate = true) {
    setAnimate(animate);
    onChange?.(next);
  }
  return (
    <DndContext
      accessibility={{
        screenReaderInstructions: { draggable: t('dragInstructions') },
        announcements: {
          onDragStart: () => t('dragStarted'),
          onDragEnd: () => t('dragEnded'),
          onDragCancel: () => t('dragCancelled'),
          onDragOver: () => undefined,
        },
      }}
      sensors={sensors}
      onDragStart={start}
      onDragMove={move}
      onDragCancel={cancel}
      onDragEnd={(event) => {
        setAnimate(!active?.keyboard);
        end(event);
      }}
    >
      <Context
        value={{
          layout: preview ?? layout,
          change: onChange && desktop ? change : undefined,
          animate: active?.keyboard ? false : animate,
          dragging: active?.key,
        }}
      >
        <div
          ref={gridRef}
          data-dashboard-grid
          className="grid min-h-56 auto-rows-[48px] grid-cols-4 gap-3 max-sm:flex max-sm:flex-col [&>div]:contents"
        >
          {children}
        </div>
        <DragOverlay
          dropAnimation={
            reducedMotion || active?.keyboard
              ? null
              : { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          }
        >
          {active && (
            <div
              style={{ width: active.width, height: active.height }}
              className="pointer-events-none flex items-start gap-2 overflow-hidden rounded-md border-2 border-border-brand bg-surface-default/90 p-3 text-text-primary shadow-xl"
            >
              <GripVertical size={18} aria-hidden />
              <span className="truncate text-sm font-medium">{active.title || t('moveItem')}</span>
            </div>
          )}
        </DragOverlay>
      </Context>
    </DndContext>
  );
}
interface ItemProps {
  type: DashboardLayoutItem['type'];
  id: number;
  children: ReactNode;
}
export function DashboardGridItem({ type, id, children }: ItemProps) {
  const { layout, change, animate, dragging } = useContext(Context);
  const reducedMotion = useReducedMotion();
  const t = useTranslations('dashboardBuilder');
  const key = layoutItemKey({ type, id });
  const item = layout.items.find((entry) => layoutItemKey(entry) === key);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: key,
    disabled: !change || !item,
  });
  if (!item) return children;
  return (
    <motion.section
      ref={(node) => {
        setNodeRef(node);
        setActivatorNodeRef(node);
      }}
      role={change ? 'group' : undefined}
      tabIndex={change ? 0 : undefined}
      aria-label={change ? t('moveItem') : undefined}
      aria-describedby={change ? attributes['aria-describedby'] : undefined}
      aria-roledescription={change ? attributes['aria-roledescription'] : undefined}
      onPointerDown={(event) => {
        if (
          !change ||
          event.pointerType === 'touch' ||
          !(event.target instanceof Element) ||
          event.target.closest(
            'button, a, input, select, textarea, [role="button"], [role="link"], [contenteditable]:not([contenteditable="false"])',
          )
        )
          return;
        listeners?.onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        if (change && event.target === event.currentTarget) listeners?.onKeyDown?.(event);
      }}
      data-dashboard-key={key}
      layout={!isDragging && animate && !reducedMotion ? 'position' : false}
      transition={{ layout: { duration: 0.26, ease: [0.22, 1, 0.36, 1] } }}
      className={`group/dashboard-item relative flex min-h-0 min-w-0 flex-col rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-brand max-sm:min-h-56 ${change ? '[&_.highcharts-container]:cursor-inherit [&_.highcharts-point]:cursor-inherit [&_.highcharts-root]:cursor-inherit [&_.highcharts-series]:cursor-inherit cursor-grab active:cursor-grabbing' : ''} ${isDragging ? 'cursor-grabbing bg-surface-info-subtle outline-2 outline-border-brand outline-dashed' : ''}`}
      style={{
        gridColumn: `${item.x + 1} / span ${item.w}`,
        gridRow: `${item.y + 1} / span ${item.h}`,
        order: item.y * 4 + item.x,
      }}
    >
      <div
        className={`min-h-0 flex-1 [&>article]:h-full! [&>article]:min-h-0! [&>div]:h-full! [&>section]:h-full! [&>section]:min-h-0! ${isDragging ? 'pointer-events-none opacity-25' : ''}`}
      >
        {children}
      </div>
      {change &&
        !dragging &&
        resizeDirections.map((direction) => (
          <DashboardResizeHandle
            key={direction}
            direction={direction}
            item={item}
            layout={layout}
            onChange={change}
          />
        ))}
    </motion.section>
  );
}
