import type { SupportTicket } from "@/lib/validators/ticket";

export type ParsedTicketBatch = {
  sourceFormat: "json" | "csv" | "txt";
  tickets: SupportTicket[];
  parseErrors: string[];
};

export type TicketParser = {
  parse: (content: string) => ParsedTicketBatch;
  supportedExtensions: string[];
};
