import { z } from "zod";

export const ticketPrioritySchema = z.enum(["low", "medium", "high", "critical"]);

export const ticketCategorySchema = z.enum([
  "billing",
  "technical",
  "account",
  "shipping",
  "general",
]);

export const supportTicketSchema = z.object({
  id: z.string(),
  subject: z.string(),
  body: z.string(),
  customerId: z.string().optional(),
  createdAt: z.string().datetime().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export const triageResultSchema = z.object({
  ticketId: z.string(),
  priority: ticketPrioritySchema,
  category: ticketCategorySchema,
  confidence: z.number().min(0).max(1),
  rationale: z.string().optional(),
});

export type TicketPriority = z.infer<typeof ticketPrioritySchema>;
export type TicketCategory = z.infer<typeof ticketCategorySchema>;
export type SupportTicket = z.infer<typeof supportTicketSchema>;
export type TriageResult = z.infer<typeof triageResultSchema>;
