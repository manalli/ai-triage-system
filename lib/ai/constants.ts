export const MIN_QUEUE_DELAY_MS = 500;
export const MAX_QUEUE_DELAY_MS = 1000;
export const DEFAULT_QUEUE_DELAY_MS = 750;

export const MIN_BATCH_SIZE = 5;
export const MAX_BATCH_SIZE = 10;
export const DEFAULT_BATCH_SIZE = 5;
export const DEFAULT_INTER_REQUEST_DELAY_MS = DEFAULT_QUEUE_DELAY_MS;

export const TRIAGE_CATEGORIES = [
  "Billing",
  "Technical Issue",
  "Order Status",
  "Complaint",
  "Account Access",
  "Refund Request",
  "General Inquiry",
  "Spam",
  "Unknown",
  "Other",
] as const;

export const TRIAGE_PRIORITIES = ["P0", "P1", "P2", "P3"] as const;

export const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";
export const HUMAN_REVIEW_CONFIDENCE_THRESHOLD = 0.7;
export const RATE_LIMIT_RETRY_DELAY_MS = 1500;
export { DEFAULT_TRIAGE_TIMEOUT_MS, DEFAULT_TRIAGE_MAX_ATTEMPTS } from "./timeout";
