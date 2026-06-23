export type TriageRequestMetrics = {
  requestId: string;
  messageCount: number;
  latencyMs: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  model: string;
  timestamp: string;
  chunkIndex?: number;
  chunkCount?: number;
};

type TokenUsageInput = {
  promptText: string;
  completionText: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
};

export function estimateTokenUsage(input: TokenUsageInput): {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
} {
  const promptTokens = input.usageMetadata?.promptTokenCount ?? estimateTokens(input.promptText);
  const completionTokens =
    input.usageMetadata?.candidatesTokenCount ?? estimateTokens(input.completionText);
  const totalTokens =
    input.usageMetadata?.totalTokenCount ?? promptTokens + completionTokens;

  return {
    promptTokens,
    completionTokens,
    totalTokens,
  };
}

export function logTriageMetrics(metrics: TriageRequestMetrics): void {
  const chunkLabel =
    metrics.chunkIndex && metrics.chunkCount
      ? ` chunk ${metrics.chunkIndex}/${metrics.chunkCount}`
      : "";

  console.info(
    `[TriageEngine]${chunkLabel} ${metrics.messageCount} message(s) classified in ${metrics.latencyMs}ms (${metrics.totalTokens} tokens)`,
    metrics,
  );
}

function estimateTokens(text: string): number {
  if (!text) {
    return 0;
  }

  return Math.ceil(text.length / 4);
}
