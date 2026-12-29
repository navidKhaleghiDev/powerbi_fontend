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
export type DashboardLayoutPosition = Pick<DashboardLayoutItem, 'x' | 'y' | 'w' | 'h'>;

export interface DashboardResizeEdges {
  horizontal?: 'start' | 'end';
  vertical?: 'top' | 'bottom';
}

const positionSchema = z.object({
  x: z.number().int(),
  y: z.number().int(),
  w: z.number().int().min(1).max(4),
  h: z.number().int().min(1).max(16),
});
export const dashboardLayoutSchema = z.object({
  version: z.literal(1),
  columns: z.literal(4),
  items: z.array(
    positionSchema.extend({
      type: z.enum(['chart', 'indicator']),
      id: z.number().int().positive(),
    }),
  ),
});

export function getLayoutPosition(
  layout: DashboardLayout,
  type: DashboardLayoutItem['type'],
  id: number,
): DashboardLayoutPosition | undefined {
  const item = layout.items.find((entry) => entry.type === type && entry.id === id);
  return item ? { x: item.x, y: item.y, w: item.w, h: item.h } : undefined;
}
const attachmentLayoutSchema = z.tuple([
  z.tuple([positionSchema.shape.w, positionSchema.shape.h]),
  z.tuple([positionSchema.shape.x, positionSchema.shape.y]),
]);
export type DashboardAttachmentLayout = z.infer<typeof attachmentLayoutSchema>;

export function toDashboardAttachmentLayout(
  position: DashboardLayoutPosition,
): DashboardAttachmentLayout {
  return [
    [position.w, position.h],
    [position.x, position.y],
  ];
}

export function getIndicatorLayoutPosition(
  indicatorIds: readonly number[],
  indicatorId: number,
): DashboardLayoutPosition {
  const index = Math.max(0, indicatorIds.indexOf(indicatorId));
  return { x: index % 4, y: Math.floor(index / 4), w: 1, h: 1 };
}

export function getNextChartLayoutPosition(
  value: unknown,
  charts: { id: number; layout?: unknown }[],
  chartId: number,
): DashboardLayoutPosition {
  const members = [...new Set([...charts.map(({ id }) => id), chartId])].map((id) => ({
    type: 'chart' as const,
    id,
  }));
  const layout = normalizeLayout(restoreDashboardLayout(value, charts, []), members);
  return getChartLayoutPosition(layout, chartId) ?? { x: 0, y: 0, w: 2, h: 4 };
}

const restoredPositionSchema = z.union([
  attachmentLayoutSchema.transform(([[w, h], [x, y]]) => ({ x, y, w, h })),
  positionSchema,
]);

export function getChartLayoutPosition(
  layout: DashboardLayout,
  chartId: number,
): DashboardLayoutPosition | undefined {
  const item = layout.items.find((entry) => entry.type === 'chart' && entry.id === chartId);
  if (!item) return undefined;
  return { x: item.x, y: item.y, w: item.w, h: item.h };
}

export function restoreDashboardLayout(
  value: unknown,
  charts: { id: number; layout?: unknown }[],
  indicatorIds: number[],
): DashboardLayout | undefined {
  const legacy = z.object({ version: z.literal(1), items: z.array(z.unknown()) }).safeParse(value);
  const positionedCharts = charts.flatMap((chart) => {
    const position = restoredPositionSchema.safeParse(chart.layout);
    return position.success ? [{ type: 'chart' as const, id: chart.id, ...position.data }] : [];
  });
  if (!positionedCharts.length && !legacy.success) return undefined;
  const positionedIds = new Set(positionedCharts.map(({ id }) => id));
  return normalizeLayout(
    { version: 1, items: [...positionedCharts, ...(legacy.success ? legacy.data.items : [])] },
    [
      ...positionedCharts.map(({ type, id }) => ({ type, id })),
      ...indicatorIds.map((id) => ({ type: 'indicator' as const, id })),
      ...charts
        .filter(({ id }) => !positionedIds.has(id))
        .map(({ id }) => ({ type: 'chart' as const, id })),
    ],
  );
}

export function restoreBuilderDashboardLayout(
  value: unknown,
  charts: { id: number; layout?: unknown }[],
  cards: Record<string, { width: number; height: number; order?: number }>,
): DashboardLayout {
  const restored = restoreDashboardLayout(value, charts, []);
  if (restored) return restored;
  const ordered = [...charts].sort(
    (a, b) =>
      (cards[`server-${a.id}`]?.order ?? charts.indexOf(a)) -
      (cards[`server-${b.id}`]?.order ?? charts.indexOf(b)),
  );
  return normalizeLayout(
    {
      version: 1,
      items: ordered.flatMap(({ id }) => {
        const card = cards[`server-${id}`];
        return card ? [{ type: 'chart', id, x: 0, y: 0, w: card.width, h: card.height * 4 }] : [];
      }),
    },
    ordered.map(({ id }) => ({ type: 'chart', id })),
  );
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
    const parsed = positionSchema
      .extend({
        type: z.enum(['chart', 'indicator']),
        id: z.number().int().positive(),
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
      w: member.type === 'chart' ? 2 : 1,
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
export function resizeLayoutFromEdges(
  layout: DashboardLayout,
  item: DashboardLayoutItem,
  edges: DashboardResizeEdges,
  dx: number,
  dy: number,
): DashboardLayout {
  const next = { ...item };
  if (edges.horizontal === 'start') {
    const end = item.x + item.w;
    next.x = Math.max(0, Math.min(end - 1, item.x + dx));
    next.w = end - next.x;
  } else if (edges.horizontal === 'end') {
    next.w = Math.max(1, Math.min(4 - item.x, item.w + dx));
  }
  if (edges.vertical === 'top') {
    const bottom = item.y + item.h;
    const minHeight = Math.min(2, bottom);
    next.y = Math.max(0, bottom - 16, Math.min(bottom - minHeight, item.y + dy));
    next.h = bottom - next.y;
  } else if (edges.vertical === 'bottom') {
    next.h = Math.max(2, Math.min(16, item.h + dy));
  }
  return resizeLayout(layout, next);
}

function placeLayoutItem(layout: DashboardLayout, target: DashboardLayoutItem): DashboardLayout {
  const rest = layout.items.filter((item) => item.type !== target.type || item.id !== target.id);
  return normalizeLayout({ ...layout, items: [target, ...rest] }, [target, ...rest]);
}
