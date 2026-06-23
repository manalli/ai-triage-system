import "server-only";

import { chunkMessages, estimateApiCalls, resolveBatchSize } from "./batch-strategy";
import {
  DEFAULT_BATCH_SIZE,
  DEFAULT_TRIAGE_MAX_ATTEMPTS,
  DEFAULT_TRIAGE_TIMEOUT_MS,
  RATE_LIMIT_RETRY_DELAY_MS,
} from "./constants";
import { generateTriageJson } from "./groq-provider";
import { getGroqRetryDelayMs, isGroqQuotaError } from "./groq-errors";
import { applyGuardrails } from "./guardrails";
import { createFallbackClassification } from "./policy";
import { buildBatchPrompt, buildRetryPrompt } from "./prompts";
import { isRateLimitError, isRetryableTriageError, withRetry } from "./retry";
import {
  triageBatchResponseSchema,
  type TriageClassification,
  type TriageMessage,
} from "./schemas";
import { safeJsonParse } from "./safe-json-parse";
import { getTriageRequestQueue, sleep } from "./triage-request-queue";
import { estimateTokenUsage, logTriageMetrics, type TriageRequestMetrics } from "./triage-logger";

export type ClassifyBatchOptions = {
  batchSize?: number;
  requestId?: string;
  timeoutMs?: number;
  maxAttempts?: number;
};

export type ClassifyBatchResult = {
  results: TriageClassification[];
  metrics: TriageRequestMetrics[];
  apiCallCount: number;
  batchCount: number;
};

export async function classifyBatch(
  messages: TriageMessage[],
  options: ClassifyBatchOptions = {},
): Promise<ClassifyBatchResult> {
  if (messages.length === 0) {
    return { results: [], metrics: [], apiCallCount: 0, batchCount: 0 };
  }

  const batchSize = resolveBatchSize(options.batchSize ?? DEFAULT_BATCH_SIZE);
  const batches = chunkMessages(messages, batchSize);
  const results: TriageClassification[] = [];
  const metrics: TriageRequestMetrics[] = [];
  const queue = getTriageRequestQueue();

  console.info(
    `[TriageEngine] queueing ${batches.length} batch(es) for ${messages.length} message(s)`,
  );

  for (const [index, batch] of batches.entries()) {
    const requestId = `${options.requestId ?? "triage"}-batch-${index + 1}`;

    const batchResult = await queue.enqueue({
      label: requestId,
      messageCount: batch.length,
      batchIndex: index + 1,
      batchCount: batches.length,
      run: () =>
        classifyBatchChunk(batch, {
          requestId,
          timeoutMs: options.timeoutMs,
          maxAttempts: options.maxAttempts,
          chunkIndex: index + 1,
          chunkCount: batches.length,
        }),
    });

    results.push(...batchResult.results);
    metrics.push(batchResult.metrics);
  }

  return {
    results,
    metrics,
    apiCallCount: estimateApiCalls(messages.length, batchSize),
    batchCount: batches.length,
  };
}

async function classifyBatchChunk(
  messages: TriageMessage[],
  options: {
    requestId: string;
    timeoutMs?: number;
    maxAttempts?: number;
    chunkIndex: number;
    chunkCount: number;
  },
): Promise<{ results: TriageClassification[]; metrics: TriageRequestMetrics }> {
  const startedAt = Date.now();
  const prompt = buildBatchPrompt(messages);
  const timeoutMs = options.timeoutMs ?? DEFAULT_TRIAGE_TIMEOUT_MS;
  const maxAttempts = options.maxAttempts ?? DEFAULT_TRIAGE_MAX_ATTEMPTS;
  let completionText = "";
  let usageMetadata: TriageRequestMetrics | undefined;

  try {
    const parsed = await withRetry(
      async (attempt) => {
        const activePrompt = attempt === 1 ? prompt : buildRetryPrompt(messages);
        const response = await generateTriageJson(activePrompt, {
          timeoutMs,
          messages,
        });
        completionText = response.text;

        const parseResult = safeJsonParse(response.text, triageBatchResponseSchema);
        if (!parseResult.success) {
          throw new Error(`Invalid triage JSON: ${parseResult.error}`);
        }

        usageMetadata = buildMetrics({
          requestId: options.requestId,
          messageCount: messages.length,
          startedAt,
          promptText: activePrompt,
          completionText: response.text,
          usageMetadata: response.usageMetadata,
          chunkIndex: options.chunkIndex,
          chunkCount: options.chunkCount,
        });

        return parseResult.data;
      },
      {
        maxAttempts,
        shouldRetry: (error, attempt) => {
          if (isGroqQuotaError(error) && error.isQuotaExhausted) {
            return false;
          }

          if (attempt >= maxAttempts) {
            return false;
          }

          return isRetryableTriageError(error);
        },
        onRetry: async (error, attempt) => {
          console.warn(
            `[TriageEngine] retrying batch ${options.requestId} (attempt ${attempt + 1}/${maxAttempts})`,
            error instanceof Error ? error.message : error,
          );

          const retryDelayMs = getGroqRetryDelayMs(error);
          if (retryDelayMs) {
            const waitMs = Math.min(retryDelayMs + 500, 90_000);
            console.warn(`[TriageEngine] waiting ${waitMs}ms before rate-limit retry`);
            await sleep(waitMs);
            return;
          }

          if (isRateLimitError(error)) {
            await sleep(RATE_LIMIT_RETRY_DELAY_MS * attempt);
          }
        },
      },
    );

    const normalized = normalizeBatchResults(messages, parsed.results);
    logTriageMetrics(usageMetadata!);

    return {
      results: normalized,
      metrics: usageMetadata!,
    };
  } catch (error) {
    if (isGroqQuotaError(error)) {
      console.warn("[TriageEngine] Groq quota/rate limit error", error.message);
      throw error;
    }

    console.warn("[TriageEngine] batch classification failed", error);

    const metrics = buildMetrics({
      requestId: options.requestId,
      messageCount: messages.length,
      startedAt,
      promptText: prompt,
      completionText,
      chunkIndex: options.chunkIndex,
      chunkCount: options.chunkCount,
    });

    logTriageMetrics(metrics);

    return {
      results: messages.map((message) => createFallbackClassification(message)),
      metrics,
    };
  }
}

function normalizeBatchResults(
  inputMessages: TriageMessage[],
  modelResults: TriageClassification[],
): TriageClassification[] {
  const byId = new Map(modelResults.map((result) => [result.id, result]));

  return inputMessages.map((message) => {
    const matched = byId.get(message.id);
    const guarded = applyGuardrails(message, matched);

    if (guarded.usedFallback) {
      console.warn("[TriageEngine] guardrail fallback applied", {
        messageId: message.id,
        validationErrors: guarded.validationErrors,
        injectionDetected: guarded.injection.detected,
      });
    } else if (guarded.injection.detected) {
      console.warn("[TriageEngine] prompt injection detected", {
        messageId: message.id,
        riskScore: guarded.injection.riskScore,
        matchedPatterns: guarded.injection.matchedPatterns,
      });
    }

    return guarded.classification;
  });
}

function buildMetrics(input: {
  requestId: string;
  messageCount: number;
  startedAt: number;
  promptText: string;
  completionText: string;
  chunkIndex: number;
  chunkCount: number;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
}): TriageRequestMetrics {
  const tokens = estimateTokenUsage({
    promptText: input.promptText,
    completionText: input.completionText,
    usageMetadata: input.usageMetadata,
  });

  return {
    requestId: input.requestId,
    messageCount: input.messageCount,
    latencyMs: Date.now() - input.startedAt,
    model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
    timestamp: new Date().toISOString(),
    chunkIndex: input.chunkIndex,
    chunkCount: input.chunkCount,
    ...tokens,
  };
}
