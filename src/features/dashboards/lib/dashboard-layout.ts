import { z } from 'zod';

export interface DashboardLayoutItem {
  type: 'chart' | 'indicator';
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface DashboardLayout {
  version: 1;
  columns: 4;
  items: DashboardLayoutItem[];
}
export function overlaps(a: DashboardLayoutItem, b: DashboardLayoutItem) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
export function normalizeLayout(
  value: unknown,
  members: Pick<DashboardLayoutItem, 'type' | 'id'>[],
): DashboardLayout {
  const raw: unknown[] =
    typeof value === 'object' &&
    value !== null &&
    'version' in value &&
    value.version === 1 &&
    'items' in value &&
    Array.isArray(value.items)
      ? value.items
      : [];
  const items: DashboardLayoutItem[] = [];
  for (const member of members) {
    if (items.some((item) => item.type === member.type && item.id === member.id)) continue;
    const parsed = z
      .object({
        type: z.enum(['chart', 'indicator']),
        id: z.number().int().positive(),
        x: z.number().int(),
        y: z.number().int(),
        w: z.number().int().min(1).max(4),
        h: z.number().int().min(1).max(16),
      })
      .safeParse(
        raw.find(
          (entry) =>
            typeof entry === 'object' &&
            entry !== null &&
            'type' in entry &&
            'id' in entry &&
            entry.type === member.type &&
            entry.id === member.id,
        ),
      );
    const saved = parsed.success ? parsed.data : undefined;
    const candidate: DashboardLayoutItem = {
      ...member,
      x: 0,
      y: 0,
      w: member.type === 'chart' ? 4 : 1,
      h: member.type === 'chart' ? 4 : 2,
    };
    if (saved)
      Object.assign(candidate, saved, {
        x: Math.max(0, Math.min(4 - saved.w, saved.x)),
        y: Math.max(0, Math.min(9999, saved.y)),
      });
    while (items.some((item) => overlaps(item, candidate))) {
      candidate.x++;
      if (candidate.x + candidate.w > 4) {
        candidate.x = 0;
        candidate.y++;
      }
    }
    items.push(candidate);
  }
  return { version: 1, columns: 4, items };
}
export function moveLayout(layout: DashboardLayout, target: DashboardLayoutItem): DashboardLayout {
  const current = layout.items.find((item) => item.type === target.type && item.id === target.id);
  return placeLayoutItem(layout, {
    ...target,
    w: current?.w ?? target.w,
    h: current?.h ?? target.h,
  });
}
export function resizeLayout(
  layout: DashboardLayout,
  target: DashboardLayoutItem,
): DashboardLayout {
  return placeLayoutItem(layout, target);
}
function placeLayoutItem(layout: DashboardLayout, target: DashboardLayoutItem): DashboardLayout {
  const rest = layout.items.filter((item) => item.type !== target.type || item.id !== target.id);
  return normalizeLayout({ ...layout, items: [target, ...rest] }, [target, ...rest]);
}
