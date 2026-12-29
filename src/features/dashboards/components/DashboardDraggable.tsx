import { useDraggable } from '@dnd-kit/core';
import { useTranslations } from 'use-intl';

import type { BuilderItemType } from '../lib/dashboard-builder-form';
import type { ReactNode } from 'react';

interface PropsType {
  type: BuilderItemType;
  id: number;
  title: string;
  source: 'library' | 'canvas';
  disabled?: boolean;
  children: ReactNode;
}

export function DashboardDraggable({
  type,
  id,
  title,
  source,
  disabled = false,
  children,
}: PropsType) {
  const t = useTranslations('dashboardBuilder');
  const { setNodeRef, attributes, listeners, isDragging } = useDraggable({
    id: `${source}:${type}:${id}`,
    data: { type, id, source, title },
    disabled,
  });
  return (
    <div
      ref={setNodeRef}
      role="group"
      tabIndex={disabled ? undefined : 0}
      aria-label={disabled ? undefined : t('moveNamedItem', { name: title })}
      aria-describedby={disabled ? undefined : attributes['aria-describedby']}
      aria-roledescription={disabled ? undefined : attributes['aria-roledescription']}
      className={`h-full min-h-0 min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-info ${disabled ? '' : 'cursor-grab active:cursor-grabbing'} ${isDragging ? 'opacity-30' : ''}`}
      onPointerDown={(event) => {
        if (
          event.pointerType === 'touch' ||
          !(event.target instanceof Element) ||
          event.target.closest(
            'button,a,input,select,textarea,[role="checkbox"],[contenteditable="true"],.react-resizable-handle',
          )
        )
          return;
        listeners?.onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        if (event.target === event.currentTarget) listeners?.onKeyDown?.(event);
      }}
    >
      {children}
    </div>
  );
}
