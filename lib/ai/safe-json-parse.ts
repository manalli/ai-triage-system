import type { ZodSchema } from "zod";

export type SafeJsonParseSuccess<T> = {
  success: true;
  data: T;
};

export type SafeJsonParseFailure = {
  success: false;
  error: string;
};

export type SafeJsonParseResult<T> = SafeJsonParseSuccess<T> | SafeJsonParseFailure;

export function safeJsonParse<T>(raw: string, schema: ZodSchema<T>): SafeJsonParseResult<T> {
  const cleaned = stripJsonFence(raw);

  try {
    const parsed = JSON.parse(cleaned) as unknown;
    const validated = schema.safeParse(parsed);

    if (!validated.success) {
      return {
        success: false,
        error: validated.error.issues.map((issue) => issue.message).join("; "),
      };
    }

    return {
      success: true,
      data: validated.data,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Invalid JSON payload.",
    };
  }
}

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();

  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}
