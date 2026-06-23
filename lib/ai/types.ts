import type { SupportTicket, TriageResult } from "@/lib/validators/ticket";

export type TriageContext = {
  ticket: SupportTicket;
  systemPrompt?: string;
};

export type TriageProvider = {
  classify: (context: TriageContext) => Promise<TriageResult>;
};

export type AIProviderConfig = {
  model: string;
  temperature?: number;
  maxTokens?: number;
};
