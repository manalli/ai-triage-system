import { isGroqQuotaError } from "./groq-errors";

export type RetryOptions = {
  maxAttempts?: number;
  shouldRetry?: (error: unknown, attempt: number) => boolean;
  onRetry?: (error: unknown, attempt: number) => void | Promise<void>;
};

export function isRateLimitError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message.toLowerCase();
  return (
    message.includes("429") ||
    message.includes("rate limit") ||
    message.includes("quota") ||
    message.includes("resource exhausted")
  );
}

export function isRetryableTriageError(error: unknown): boolean {
  if (isGroqQuotaError(error) && error.isQuotaExhausted) {
    return false;
  }

  if (isRateLimitError(error)) {
    return true;
  }

  if (error instanceof Error) {
    if (error.name === "TimeoutError") {
      return true;
    }

    const message = error.message.toLowerCase();
    return (
      message.includes("json") ||
      message.includes("invalid") ||
      message.includes("parse") ||
      message.includes("timed out") ||
      message.includes("empty response")
    );
  }

  return false;
}

export async function withRetry<T>(
  operation: (attempt: number) => Promise<T>,
  options: RetryOptions = {},
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation(attempt);
    } catch (error) {
      lastError = error;

      const canRetry =
        attempt < maxAttempts && (options.shouldRetry?.(error, attempt) ?? isRetryableTriageError(error));

      if (!canRetry) {
        break;
      }

      await options.onRetry?.(error, attempt);
    }
  }

  throw lastError;
}
