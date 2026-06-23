import "server-only";

import { classifyBatch, type ClassifyBatchOptions } from "./classify-batch";
import { toTriageOutput, type TriageOutput } from "./output";
import { createFallbackClassification } from "./policy";
import type { TriageMessage } from "./schemas";
import type { TriageRequestMetrics } from "./triage-logger";

export type ClassifyMessageOptions = Omit<ClassifyBatchOptions, "batchSize">;

export type ClassifyMessageResult = {
  result: TriageOutput;
  metrics: TriageRequestMetrics;
};

export async function classifyMessage(
  message: TriageMessage,
  options: ClassifyMessageOptions = {},
): Promise<ClassifyMessageResult> {
  const batch = await classifyBatch([message], {
    ...options,
    batchSize: 1,
    requestId: options.requestId ?? `message-${message.id}`,
  });

  const classification = batch.results[0] ?? createFallbackClassification(message);

  return {
    result: toTriageOutput(classification),
    metrics: batch.metrics[0] ?? {
      requestId: options.requestId ?? `message-${message.id}`,
      messageCount: 1,
      latencyMs: 0,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      model: process.env.GROQ_MODEL ?? "llama-3.3-70b-versatile",
      timestamp: new Date().toISOString(),
    },
  };
}
