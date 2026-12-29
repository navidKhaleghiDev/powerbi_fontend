import { moveLayout, normalizeLayout, type DashboardLayout } from './dashboard-layout';

import type { BuilderItemType } from './dashboard-builder-form';

export interface BuilderDragItem {
  type: BuilderItemType;
  id: number;
  source: 'library' | 'canvas';
  title: string;
}

export function readBuilderDragItem(value: unknown): BuilderDragItem | null {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('type' in value) ||
    !('id' in value) ||
    !('source' in value) ||
    !('title' in value) ||
    (value.type !== 'chart' && value.type !== 'indicator') ||
    typeof value.id !== 'number' ||
    !Number.isInteger(value.id) ||
    value.id <= 0 ||
    (value.source !== 'library' && value.source !== 'canvas') ||
    typeof value.title !== 'string'
  )
    return null;
  return { type: value.type, id: value.id, source: value.source, title: value.title };
}

export function builderDropLayout(
  layout: DashboardLayout,
  item: BuilderDragItem,
  position: { x: number; y: number },
): DashboardLayout {
  const existing = layout.items.find((entry) => entry.id === item.id && entry.type === item.type);
  if (item.source === 'library' && existing) return layout;
  const initial = existing ?? {
    type: item.type,
    id: item.id,
    x: 0,
    y: 0,
    w: item.type === 'chart' ? 2 : 1,
    h: item.type === 'chart' ? 4 : 2,
  };
  const base = normalizeLayout({ ...layout, items: [...layout.items, initial] }, [
    ...layout.items,
    initial,
  ]);
  return moveLayout(base, {
    ...initial,
    x: Math.max(0, Math.min(4 - initial.w, position.x)),
    y: Math.max(0, position.y),
  });
}
