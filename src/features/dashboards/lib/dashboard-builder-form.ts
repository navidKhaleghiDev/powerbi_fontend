import { z } from 'zod';

import {
  dashboardLayoutSchema,
  normalizeLayout,
  type DashboardLayout,
  type DashboardLayoutItem,
} from './dashboard-layout';

const idSchema = z.number().int().positive();
const scalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const dashboardBuilderSchema = z.object({
  title: z.string().trim().min(1, 'titleRequired').max(100, 'titleTooLong'),
  selectedIds: z.array(idSchema),
  selectedIndicatorIds: z.array(idSchema),
  gridLayout: dashboardLayoutSchema,
  indicatorLayout: dashboardLayoutSchema,
  widgetEdits: z.record(
    z.string(),
    z.object({ title: z.string(), type: z.enum(['bar', 'line', 'pie', 'table', 'number']) }),
  ),
  filterSelections: z.array(
    z.union([
      z.object({ filter_id: idSchema, value: z.array(scalarSchema) }),
      z.object({ filter_id: idSchema, from_date: z.string(), to_date: z.string() }),
    ]),
  ),
});

export type DashboardBuilderValues = z.infer<typeof dashboardBuilderSchema>;
export type BuilderItemType = DashboardLayoutItem['type'];

export function emptyBuilderValues(): DashboardBuilderValues {
  return {
    title: '',
    selectedIds: [],
    selectedIndicatorIds: [],
    gridLayout: { version: 1, columns: 4, items: [] },
    indicatorLayout: { version: 1, columns: 4, items: [] },
    widgetEdits: {},
    filterSelections: [],
  };
}

export function addBuilderItems(
  layout: DashboardLayout,
  selectedIds: readonly number[],
  type: BuilderItemType,
  ids: readonly number[],
) {
  const nextIds = [...new Set([...selectedIds, ...ids])];
  return {
    ids: nextIds,
    layout: normalizeLayout(
      layout,
      nextIds.map((id) => ({ type, id })),
    ),
  };
}

export function restoreIndicatorLayout(
  ids: number[],
  attachments: { id: number; layout?: unknown }[],
  fallback: DashboardLayout | undefined,
  cards: Record<string, { width: number; height: number; order?: number }>,
): DashboardLayout {
  const position = z.union([
    z
      .tuple([z.tuple([z.number(), z.number()]), z.tuple([z.number(), z.number()])])
      .transform(([[w, h], [x, y]]) => ({ w, h, x, y })),
    z.object({ w: z.number(), h: z.number(), x: z.number(), y: z.number() }),
  ]);
  const items = ids.flatMap((id) => {
    const parsed = position.safeParse(attachments.find((item) => item.id === id)?.layout);
    const saved = fallback?.items.find((item) => item.id === id && item.type === 'indicator');
    const card = cards[`indicator-${id}`];
    const geometry = parsed.success ? parsed.data : saved;
    if (geometry) return [{ ...geometry, type: 'indicator' as const, id }];
    return card
      ? [{ type: 'indicator' as const, id, x: 0, y: 0, w: card.width, h: card.height * 2 }]
      : [];
  });
  return normalizeLayout(
    { version: 1, items },
    ids.map((id) => ({ type: 'indicator', id })),
  );
}
