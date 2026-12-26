import { z } from 'zod';

export function customMeasureSchema(required: string) {
  return z.object({
    title: z.string().trim().min(1, required),
    expression: z.string().trim().min(1, required),
    description: z.string().trim(),
  });
}

export type CustomMeasureFormValues = z.infer<ReturnType<typeof customMeasureSchema>>;
