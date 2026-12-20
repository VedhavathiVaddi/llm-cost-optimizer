import { z } from 'zod';
import { getModel } from './catalog';
export const TASKS = ['chat', 'classification', 'summarisation', 'code', 'rag', 'agentic'] as const;
export const QUALITIES = ['frontier', 'good_enough', 'cheapest'] as const;
export const LineSchema = z.object({
  label: z.string().max(80).default(''),
  modelId: z.string().refine((id) => !!getModel(id), 'unknown model'),
  requestsPerMonth: z.number().min(0).max(1e10),
  inputTokens: z.number().min(0).max(2_000_000),
  outputTokens: z.number().min(0).max(1_000_000),
  task: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  prefixShare: z.number().min(0).max(1),
  batchShare: z.number().min(0).max(1),
  inferred: z.array(z.string()).default([]),
});
export type Line = z.infer<typeof LineSchema>;
export const LinesSchema = z.object({ lines: z.array(LineSchema).min(1).max(10) });
