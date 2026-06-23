import type { SupportTicket, TriageResult } from "@/lib/validators/ticket";

export type {
  TriageClassification,
  TriageMessage,
  TriageBatchResponse,
} from "./schemas";

export type { TriageRequestMetrics } from "./triage-logger";
export type { SafeJsonParseResult } from "./safe-json-parse";
export type { TriageOutput } from "./output";
export type { ClassifyBatchOptions, ClassifyBatchResult } from "./classify-batch";
export type { ClassifyMessageOptions, ClassifyMessageResult } from "./classify-message";
export type {
  QueueJob,
  QueueJobStatus,
  QueueSnapshot,
} from "./triage-request-queue";

export {
  TRIAGE_CATEGORIES,
  TRIAGE_PRIORITIES,
  DEFAULT_GROQ_MODEL,
  DEFAULT_BATCH_SIZE,
  MIN_BATCH_SIZE,
  MAX_BATCH_SIZE,
  HUMAN_REVIEW_CONFIDENCE_THRESHOLD,
  DEFAULT_TRIAGE_TIMEOUT_MS,
  DEFAULT_TRIAGE_MAX_ATTEMPTS,
  DEFAULT_INTER_REQUEST_DELAY_MS,
  DEFAULT_QUEUE_DELAY_MS,
  MIN_QUEUE_DELAY_MS,
  MAX_QUEUE_DELAY_MS,
  RATE_LIMIT_RETRY_DELAY_MS,
} from "./constants";

export {
  triageMessageSchema,
  triageClassificationSchema,
  triageBatchResponseSchema,
} from "./schemas";

export { safeJsonParse } from "./safe-json-parse";
export { withRetry, isRetryableTriageError, isRateLimitError } from "./retry";
export { withTimeout, TimeoutError } from "./timeout";
export { estimateTokenUsage, logTriageMetrics } from "./triage-logger";
export { enforceTriagePolicy, createFallbackClassification, createUncertainClassificationFallback } from "./policy";
export { toTriageOutput } from "./output";
export {
  chunkMessages,
  resolveBatchSize,
  estimateApiCalls,
} from "./batch-strategy";
export {
  TriageRequestQueue,
  getTriageRequestQueue,
  resetTriageRequestQueue,
  getTriageQueueSnapshot,
  sleep,
} from "./triage-request-queue";

export type { PromptInjectionResult } from "./guardrails";
export type { TriageValidationResult, GuardrailApplicationResult } from "./guardrails";
export {
  detectPromptInjection,
  validateTriageClassification,
  applyGuardrails,
} from "./guardrails";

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
