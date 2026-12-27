import { MoveDiagonal2 } from 'lucide-react';
import { useRef, type CSSProperties, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'use-intl';

import { DashboardIndicatorCard } from './DashboardIndicatorCard';

import type { IndicatorDetailResponse } from '@/features/kpis/api/indicator-api';

interface Props {
  detail: IndicatorDetailResponse;
  size: { width: number; height: number };
  onResize?: (size: { width: number; height: number }) => void;
  onRemove?: () => void;
  layoutControls?: ReactNode;
}

export function ResizableIndicatorCard({
  detail,
  size,
  onResize,
  onRemove,
  layoutControls,
}: Props) {
  const locale = useLocale();
  const builder = useTranslations('dashboardBuilder');
  const start = useRef<{
    x: number;
    y: number;
    width: number;
    height: number;
    columnWidth: number;
  } | null>(null);
  const width = Math.min(4, Math.max(1, size.width));
  const height = Math.min(3, Math.max(1, size.height));

  function resize(nextWidth: number, nextHeight: number) {
    onResize?.({
      width: Math.min(4, Math.max(1, nextWidth)),
      height: Math.min(3, Math.max(1, nextHeight)),
    });
  }

  return (
    <div
      className="relative col-span-full grid min-w-0 sm:[grid-column:span_var(--indicator-columns)]"
      style={
        {
          '--indicator-columns': width * 3,
          minHeight: `${6 + (height - 1) * 3}rem`,
        } as CSSProperties
      }
    >
      <DashboardIndicatorCard detail={detail} onRemove={onRemove} layoutControls={layoutControls} />
      {onResize && (
        <button
          type="button"
          className="absolute end-1 bottom-1 grid size-7 cursor-nwse-resize touch-none place-items-center rounded border border-border-subtle bg-surface-default text-icon-secondary hover:bg-surface-neutral-hover focus-visible:outline-2 focus-visible:outline-offset-1"
          aria-label={builder('resizeWidget', { name: detail.indicator.title })}
          onPointerDown={(event) => {
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            start.current = {
              x: event.clientX,
              y: event.clientY,
              width,
              height,
              columnWidth:
                (event.currentTarget.parentElement?.parentElement?.clientWidth ?? 400) / 4,
            };
          }}
          onPointerMove={(event) => {
            if (!start.current) return;
            const deltaX = (event.clientX - start.current.x) * (locale === 'fa' ? -1 : 1);
            resize(
              start.current.width + Math.round(deltaX / start.current.columnWidth),
              start.current.height + Math.round((event.clientY - start.current.y) / 48),
            );
          }}
          onPointerUp={() => {
            start.current = null;
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
          onKeyDown={(event) => {
            const horizontal = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
            const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
            if (!horizontal && !vertical) return;
            event.preventDefault();
            resize(width + horizontal * (locale === 'fa' ? -1 : 1), height + vertical);
          }}
        >
          <MoveDiagonal2 size={15} aria-hidden />
        </button>
      )}
    </div>
  );
}
