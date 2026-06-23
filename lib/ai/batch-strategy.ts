import {
  DEFAULT_BATCH_SIZE,
  MAX_BATCH_SIZE,
  MIN_BATCH_SIZE,
} from "./constants";
import type { TriageMessage } from "./schemas";

export function resolveBatchSize(batchSize = DEFAULT_BATCH_SIZE): number {
  return Math.min(MAX_BATCH_SIZE, Math.max(MIN_BATCH_SIZE, batchSize));
}

export function chunkMessages(messages: TriageMessage[], batchSize: number): TriageMessage[][] {
  const size = resolveBatchSize(batchSize);
  const chunks: TriageMessage[][] = [];

  for (let index = 0; index < messages.length; index += size) {
    chunks.push(messages.slice(index, index + size));
  }

  return chunks;
}

export function estimateApiCalls(messageCount: number, batchSize = DEFAULT_BATCH_SIZE): number {
  if (messageCount === 0) {
    return 0;
  }

  const size = resolveBatchSize(batchSize);
  return Math.ceil(messageCount / size);
}
