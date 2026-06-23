export class GroqQuotaError extends Error {
  readonly retryAfterMs?: number;
  readonly isQuotaExhausted: boolean;

  constructor(message: string, options?: { retryAfterMs?: number; isQuotaExhausted?: boolean }) {
    super(message);
    this.name = "GroqQuotaError";
    this.retryAfterMs = options?.retryAfterMs;
    this.isQuotaExhausted = options?.isQuotaExhausted ?? false;
  }
}

type ParsedGroqError = {
  isRateLimited: boolean;
  isQuotaExhausted: boolean;
  retryAfterMs?: number;
  userMessage: string;
};

export function parseGroqError(error: unknown): ParsedGroqError {
  const message = error instanceof Error ? error.message : String(error);
  const lower = message.toLowerCase();

  const retryAfterMs = extractRetryDelayMs(message);
  const isRateLimited =
    lower.includes("429") ||
    lower.includes("too many requests") ||
    lower.includes("rate limit") ||
    lower.includes("rate_limit") ||
    lower.includes("resource exhausted");

  const isQuotaExhausted =
    lower.includes("quota exceeded") ||
    lower.includes("insufficient quota") ||
    lower.includes("exceeded your current quota") ||
    lower.includes("limit: 0");

  let userMessage = "Groq API request failed.";

  if (isQuotaExhausted) {
    userMessage =
      "Groq API quota is exhausted for this model. Wait for quota reset, switch GROQ_MODEL in .env.local (e.g. llama-3.3-70b-versatile), or enable billing.";
  } else if (isRateLimited) {
    const retrySeconds = retryAfterMs ? Math.ceil(retryAfterMs / 1000) : 60;
    userMessage = `Groq rate limit hit. Please retry in about ${retrySeconds} seconds.`;
  }

  return {
    isRateLimited,
    isQuotaExhausted,
    retryAfterMs,
    userMessage,
  };
}

export function normalizeGroqError(error: unknown): Error {
  if (error instanceof GroqQuotaError) {
    return error;
  }

  const parsed = parseGroqError(error);

  if (parsed.isQuotaExhausted || parsed.isRateLimited) {
    return new GroqQuotaError(parsed.userMessage, {
      retryAfterMs: parsed.retryAfterMs,
      isQuotaExhausted: parsed.isQuotaExhausted,
    });
  }

  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}

export function isGroqQuotaError(error: unknown): error is GroqQuotaError {
  return error instanceof GroqQuotaError;
}

export function getGroqRetryDelayMs(error: unknown): number | undefined {
  if (error instanceof GroqQuotaError) {
    return error.retryAfterMs;
  }

  return parseGroqError(error).retryAfterMs;
}

function extractRetryDelayMs(message: string): number | undefined {
  const retryInMatch = message.match(/retry in (\d+(?:\.\d+)?)s/i);
  if (retryInMatch?.[1]) {
    return Math.ceil(Number(retryInMatch[1]) * 1000);
  }

  const retryAfterMatch = message.match(/retry-after[:\s]+(\d+)/i);
  if (retryAfterMatch?.[1]) {
    return Number(retryAfterMatch[1]) * 1000;
  }

  return undefined;
}
