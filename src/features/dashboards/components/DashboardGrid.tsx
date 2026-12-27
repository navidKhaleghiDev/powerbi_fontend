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
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useTranslations } from 'use-intl';

import { DashboardResizeHandle } from './DashboardResizeHandle';
import {
  normalizeLayout,
  type DashboardLayout,
  type DashboardLayoutItem,
} from '../lib/dashboard-layout';
import { layoutItemKey, useDashboardGridDrag } from '../lib/use-dashboard-grid-drag';

const Context = createContext<{
  layout: DashboardLayout;
  change?: (layout: DashboardLayout, animate?: boolean) => void;
  animate?: boolean;
  dragging?: string;
}>({ layout: { version: 1, columns: 4, items: [] } });
interface GridProps {
  legacy?: boolean;
  layout: DashboardLayout;
  onChange?: (layout: DashboardLayout) => void;
  children: ReactNode;
}
export function DashboardGrid({ layout, onChange, children, legacy }: GridProps) {
  const [animate, setAnimate] = useState(true);
  const [editing, setEditing] = useState(true);
  const [initialLayout] = useState(layout);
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
  if (legacy) return <div className="flex flex-col gap-3">{children}</div>;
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
      {onChange && (
        <div className="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="rounded border border-border-subtle bg-surface-default px-3 py-1 text-sm text-text-secondary hover:bg-surface-neutral-hover"
            aria-pressed={!editing}
            disabled={!!active}
            onClick={() => setEditing((current) => !current)}
          >
            {t(editing ? 'previewLayout' : 'editLayout')}
          </button>
          {editing && (
            <>
              <button
                type="button"
                className="rounded border border-border-subtle bg-surface-default px-3 py-1 text-sm text-text-secondary hover:bg-surface-neutral-hover"
                disabled={!!active}
                onClick={() => change(normalizeLayout(null, layout.items))}
              >
                {t('resetLayout')}
              </button>
              <button
                type="button"
                className="rounded border border-border-subtle bg-surface-default px-3 py-1 text-sm text-text-secondary hover:bg-surface-neutral-hover"
                disabled={!!active}
                onClick={() => change(normalizeLayout(initialLayout, layout.items))}
              >
                {t('cancelLayout')}
              </button>
            </>
          )}
        </div>
      )}
      <Context
        value={{
          layout: preview ?? layout,
          change: onChange && editing ? change : undefined,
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
  children: ReactNode | ((controls: ReactNode) => ReactNode);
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
  if (!item) return typeof children === 'function' ? children(null) : children;
  const controls = change ? (
    <div className="flex shrink-0 items-center gap-1 max-sm:hidden">
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={t('moveItem')}
        title={t('moveItem')}
        className="inline-flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded p-1 text-icon-secondary hover:bg-surface-neutral-hover focus-visible:outline-2 focus-visible:outline-offset-2 active:cursor-grabbing"
      >
        <GripVertical size={16} aria-hidden />
      </button>
      {!dragging && <DashboardResizeHandle item={item} layout={layout} onChange={change} />}
    </div>
  ) : null;
  return (
    <motion.section
      ref={setNodeRef}
      data-dashboard-key={key}
      layout={!isDragging && animate && !reducedMotion ? 'position' : false}
      transition={{ layout: { duration: 0.26, ease: [0.22, 1, 0.36, 1] } }}
      className={`relative flex min-h-0 min-w-0 flex-col rounded-md max-sm:min-h-56 ${isDragging ? 'bg-surface-info-subtle outline-2 outline-border-brand outline-dashed' : ''}`}
      style={{
        gridColumn: `${item.x + 1} / span ${item.w}`,
        gridRow: `${item.y + 1} / span ${item.h}`,
        order: item.y * 4 + item.x,
      }}
    >
      <div
        className={`min-h-0 flex-1 [&>article]:h-full! [&>article]:min-h-0! [&>div]:h-full! [&>section]:h-full! [&>section]:min-h-0! ${isDragging ? 'pointer-events-none opacity-25' : ''}`}
      >
        {typeof children === 'function' ? children(controls) : children}
      </div>
    </motion.section>
  );
}
