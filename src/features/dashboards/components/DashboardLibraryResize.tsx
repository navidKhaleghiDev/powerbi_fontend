import { useRef } from 'react';
import { useTranslations } from 'use-intl';

interface PropsType {
  width: number;
  onWidthChange: (width: number) => void;
}

export function DashboardLibraryResize({ width, onWidthChange }: PropsType) {
  const resizeStart = useRef<{ clientX: number; width: number; multiplier: number } | null>(null);
  const builder = useTranslations('dashboardBuilder');
  return (
    <div
      className="relative grid min-w-2 cursor-col-resize touch-none place-items-center rounded-md before:h-10 before:w-0.5 before:rounded-[2px] before:bg-[#cbd5e1] before:content-[''] hover:before:bg-[#2647b1] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#2647b1] focus-visible:before:bg-[#2647b1] [@media(max-width:720px)]:hidden"
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={builder('resizeLibrary')}
      aria-valuemin={260}
      aria-valuemax={640}
      aria-valuenow={width}
      onPointerDown={(event) => {
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        resizeStart.current = {
          clientX: event.clientX,
          width,
          multiplier: getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 : -1,
        };
      }}
      onPointerMove={(event) => {
        if (!resizeStart.current) return;
        const delta =
          (resizeStart.current.clientX - event.clientX) * resizeStart.current.multiplier;
        onWidthChange(Math.min(640, Math.max(260, resizeStart.current.width + delta)));
      }}
      onPointerUp={() => {
        resizeStart.current = null;
      }}
      onPointerCancel={() => {
        resizeStart.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault();
          const multiplier = getComputedStyle(event.currentTarget).direction === 'rtl' ? 1 : -1;
          const delta = (event.key === 'ArrowLeft' ? 16 : -16) * multiplier;
          onWidthChange(Math.min(640, Math.max(260, width + delta)));
        } else if (event.key === 'Home') {
          event.preventDefault();
          onWidthChange(260);
        } else if (event.key === 'End') {
          event.preventDefault();
          onWidthChange(640);
        }
      }}
    />
  );
}
