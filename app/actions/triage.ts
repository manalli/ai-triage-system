"use server";

import { classifyBatch } from "@/lib/ai/triage";
import { isGroqQuotaError } from "@/lib/ai/groq-errors";
import { isMockTriageEnabled } from "@/lib/ai/groq-provider";
import { extractMessages } from "@/lib/extraction";
import type { TriageClassification } from "@/lib/ai/schemas";
import type { TriageRequestMetrics } from "@/lib/ai/triage-logger";
import type {
  ExtractionWarning,
  ExtractedMessage,
  ExtractionStrategyName,
} from "@/lib/extraction";

export type TriageTestActionResult = {
  success: boolean;
  error?: string;
  mockMode?: boolean;
  extraction?: {
    strategy: ExtractionStrategyName;
    confidence: number;
    warnings: ExtractionWarning[];
    messages: ExtractedMessage[];
  };
  classifications?: TriageClassification[];
  metrics?: TriageRequestMetrics[];
};

export async function runTriageTest(text: string): Promise<TriageTestActionResult> {
  const trimmed = text.trim();

  if (!trimmed) {
    return {
      success: false,
      error: "Please enter a message before running triage.",
    };
  }

  try {
    const extraction = extractMessages(trimmed);

    if (extraction.messages.length === 0) {
      return {
        success: false,
        error: "No messages could be extracted from the input.",
        extraction: {
          strategy: extraction.strategy,
          confidence: extraction.confidence,
          warnings: extraction.warnings,
          messages: extraction.messages,
        },
      };
    }

    const triageInput = extraction.messages.map((message) => ({
      id: message.id,
      text: message.text,
    }));

    const { results, metrics } = await classifyBatch(triageInput, {
      requestId: "ui-triage-test",
    });

    return {
      success: true,
      mockMode: isMockTriageEnabled(),
      extraction: {
        strategy: extraction.strategy,
        confidence: extraction.confidence,
        warnings: extraction.warnings,
        messages: extraction.messages,
      },
      classifications: results,
      metrics,
    };
  } catch (error) {
    if (isGroqQuotaError(error)) {
      const retryHint =
        error.retryAfterMs
          ? ` Retry in about ${Math.ceil(error.retryAfterMs / 1000)} seconds.`
          : "";

      return {
        success: false,
        error: `${error.message}${retryHint} Or set MOCK_TRIAGE=true in .env.local for local testing without API calls.`,
      };
    }

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Triage failed. Check that GROQ_API_KEY is set in .env.local.",
    };
  }
}
