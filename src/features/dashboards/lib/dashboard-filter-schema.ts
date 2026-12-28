import { z } from 'zod';

export const dashboardFilterSchema = z.object({
  title: z.string().trim().min(1, 'filterRequired').max(100, 'filterTitleTooLong'),
  mart: z.string(),
  column: z.string().min(1, 'filterRequired'),
});

export type DashboardFilterValues = z.infer<typeof dashboardFilterSchema>;
