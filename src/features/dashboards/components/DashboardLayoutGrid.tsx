import { useDndContext, useDroppable } from '@dnd-kit/core';
import {
  useCallback,
  useContext,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { GridLayout, noCompactor, useContainerWidth } from 'react-grid-layout';
import { useLocale, useTranslations } from 'use-intl';

import { DashboardDraggable } from './DashboardDraggable';
import { BuilderDragPreviewContext } from '../lib/dashboard-builder-drag-context';
import {
  resizeLayout,
  resizeLayoutFromEdges,
  type DashboardLayout,
  type DashboardLayoutItem,
} from '../lib/dashboard-layout';

import 'react-grid-layout/css/styles.css';
import './dashboard-layout-grid.css';

import type { BuilderItemType } from '../lib/dashboard-builder-form';

interface PropsType {
  type: BuilderItemType;
  layout: DashboardLayout;
  onChange?: (layout: DashboardLayout) => void;
  titleFor: (id: number) => string;
  children: (item: DashboardLayoutItem) => ReactNode;
  emptyState?: ReactNode;
}

function subscribeViewport(callback: () => void) {
  const query = window.matchMedia('(min-width: 640px)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}

function desktopViewport() {
  return window.matchMedia('(min-width: 640px)').matches;
}

export function DashboardLayoutGrid({
  type,
  layout,
  onChange,
  titleFor,
  children,
  emptyState,
}: PropsType) {
  const [resizePreview, setResizePreview] = useState<DashboardLayout | null>(null);
  const resizeStart = useRef<DashboardLayout | null>(null);
  const resizeCancelled = useRef(false);
  const dragPreview = useContext(BuilderDragPreviewContext);
  const desktop = useSyncExternalStore(subscribeViewport, desktopViewport);
  const { active } = useDndContext();
  const { width, containerRef, mounted } = useContainerWidth();
  const { setNodeRef, isOver } = useDroppable({
    id: `grid:${type}`,
    disabled: !onChange || !desktop,
  });
  const setContainer = useCallback(
    (node: HTMLDivElement | null) => {
      containerRef.current = node;
      setNodeRef(node);
    },
    [containerRef, setNodeRef],
  );
  const locale = useLocale();
  const t = useTranslations('dashboardBuilder');
  const displayed = resizePreview ?? (dragPreview?.type === type ? dragPreview.layout : layout);
  const rtl = locale === 'fa';
  const editable = Boolean(onChange && desktop);

  function cancelResize() {
    resizeCancelled.current = true;
    resizeStart.current = null;
    setResizePreview(null);
  }

  return (
    <div
      ref={setContainer}
      data-builder-grid={type}
      data-keyboard-drag={dragPreview?.keyboard || undefined}
      className={`nb-layout-grid min-w-0 rounded-md ${type === 'chart' ? 'min-h-56' : 'min-h-18'} ${isOver ? 'outline-2 outline-border-info outline-dashed' : ''}`}
      onKeyDownCapture={(event) => {
        if (event.key === 'Escape' && resizeStart.current) {
          event.preventDefault();
          event.stopPropagation();
          cancelResize();
        }
      }}
      onTouchStartCapture={(event) => {
        if (event.target instanceof Element && event.target.closest('.react-resizable-handle'))
          event.stopPropagation();
      }}
      onPointerCancel={cancelResize}
    >
      {displayed.items.length === 0 ? (
        emptyState
      ) : !desktop ? (
        <div className="flex flex-col gap-3">
          {[...layout.items]
            .sort((a, b) => a.y - b.y || a.x - b.x)
            .map((item) => (
              <div
                key={`${item.type}:${item.id}`}
                className={type === 'chart' ? 'min-h-56' : 'min-h-24'}
              >
                {children(item)}
              </div>
            ))}
        </div>
      ) : mounted ? (
        <GridLayout
          width={width}
          layout={displayed.items.map((item) => ({
            i: `${item.type}:${item.id}`,
            x: item.x,
            y: item.y,
            w: item.w,
            h: item.h,
            minW: 1,
            minH: 2,
            maxW: 4,
            maxH: 16,
          }))}
          gridConfig={{
            cols: 4,
            rowHeight: 48,
            margin: [12, 12],
            containerPadding: [0, 0],
            direction: rtl ? 'rtl' : 'ltr',
          }}
          compactor={noCompactor}
          dragConfig={{ enabled: false }}
          resizeConfig={{
            enabled: editable && !active,
            handles: ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'],
            handleComponent: (axis, ref) => (
              <span
                ref={ref}
                role="button"
                tabIndex={axis === (rtl ? 'sw' : 'se') ? 0 : -1}
                className={`react-resizable-handle react-resizable-handle-${axis}`}
                aria-label={t('resizeFromEdge', { edge: t(`resizeEdges.${axis}`) })}
                onMouseDown={(event) => {
                  event.currentTarget.focus({ preventScroll: true });
                }}
                onKeyDown={(event) => {
                  const id = Number(
                    event.currentTarget
                      .closest('[data-layout-item]')
                      ?.getAttribute('data-layout-item'),
                  );
                  const item = layout.items.find((entry) => entry.id === id);
                  const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
                  const dy = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
                  if (!item || (!dx && !dy)) return;
                  event.preventDefault();
                  event.stopPropagation();
                  onChange?.(
                    resizeLayoutFromEdges(
                      layout,
                      item,
                      {
                        horizontal: axis.includes('e')
                          ? rtl
                            ? 'start'
                            : 'end'
                          : axis.includes('w')
                            ? rtl
                              ? 'end'
                              : 'start'
                            : undefined,
                        vertical: axis.includes('n')
                          ? 'top'
                          : axis.includes('s')
                            ? 'bottom'
                            : undefined,
                      },
                      dx * (rtl ? -1 : 1),
                      dy,
                    ),
                  );
                }}
              />
            ),
          }}
          onResizeStart={() => {
            resizeStart.current = layout;
            resizeCancelled.current = false;
          }}
          onResize={(_next, _old, item) => {
            const snapshot = resizeStart.current;
            const original = snapshot?.items.find(
              (entry) => `${entry.type}:${entry.id}` === item?.i,
            );
            if (snapshot && original && item && !resizeCancelled.current)
              setResizePreview(
                resizeLayout(snapshot, { ...original, x: item.x, y: item.y, w: item.w, h: item.h }),
              );
          }}
          onResizeStop={(_next, _old, item) => {
            const snapshot = resizeStart.current;
            const original = snapshot?.items.find(
              (entry) => `${entry.type}:${entry.id}` === item?.i,
            );
            if (snapshot && original && item && !resizeCancelled.current)
              onChange?.(
                resizeLayout(snapshot, { ...original, x: item.x, y: item.y, w: item.w, h: item.h }),
              );
            resizeStart.current = null;
            setResizePreview(null);
          }}
        >
          {displayed.items.map((item) => (
            <div
              key={`${item.type}:${item.id}`}
              data-layout-item={item.id}
              className="min-h-0 min-w-0"
            >
              <DashboardDraggable
                type={type}
                id={item.id}
                title={titleFor(item.id)}
                source="canvas"
                disabled={!editable}
              >
                <div className="h-full min-h-0 [&>article]:h-full! [&>article]:min-h-0! [&>section]:h-full! [&>section]:min-h-0!">
                  {children(item)}
                </div>
              </DashboardDraggable>
            </div>
          ))}
        </GridLayout>
      ) : null}
    </div>
  );
}
