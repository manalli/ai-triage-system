import { z } from "zod";

import { TRIAGE_CATEGORIES, TRIAGE_PRIORITIES } from "./constants";

export const triageMessageSchema = z.object({
  id: z.string().min(1),
  text: z.string(),
});

export const triageCategorySchema = z.enum(TRIAGE_CATEGORIES);

export const triageClassificationSchema = z.object({
  id: z.string().min(1),
  category: triageCategorySchema,
  secondary_categories: z.array(triageCategorySchema).max(5),
  priority: z.enum(TRIAGE_PRIORITIES),
  summary: z.string().min(1).max(900),
  suggested_action: z.string().min(1).max(600),
  needs_human: z.boolean(),
  confidence: z.number().min(0).max(1),
  reasoning: z.array(z.string().min(1).max(300)).min(1).max(8),
});

export const triageBatchResponseSchema = z.object({
  results: z.array(triageClassificationSchema).min(1),
});

export type TriageMessage = z.infer<typeof triageMessageSchema>;
export type TriageClassification = z.infer<typeof triageClassificationSchema>;
export type TriageBatchResponse = z.infer<typeof triageBatchResponseSchema>;
