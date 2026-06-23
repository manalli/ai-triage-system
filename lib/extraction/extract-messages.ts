import { assignMessageIds } from "./assign-ids";
import { sanitizeText, isEmptyMessage } from "./sanitize";
import { selectStrategy } from "./strategies";
import type {
  ExtractionWarning,
  ExtractedMessage,
  MessageExtractionResult,
} from "./types";

export function extractMessages(text: string): MessageExtractionResult {
  try {
    const sanitizeResult = sanitizeText(text);
    const warnings: ExtractionWarning[] = [...sanitizeResult.warnings];

    if (!sanitizeResult.text.trim()) {
      warnings.push({
        code: "input_empty",
        message: "Input text was empty after sanitization.",
        detail: `Original input length: ${text?.length ?? 0} characters.`,
      });

      return {
        messages: [],
        confidence: 0,
        warnings,
        strategy: "single_message",
      };
    }

    const strategy = selectStrategy(sanitizeResult.text);
    const strategyResult = strategy.extract(sanitizeResult.text);
    const postProcessed = postProcessMessages(strategyResult.messages);

    if (postProcessed.messages.length === 0) {
      warnings.push({
        code: "fallback_single_message",
        message: "All extracted segments were empty; preserved sanitized input as a single message.",
      });

      return {
        messages: assignMessageIds([sanitizeResult.text]),
        confidence: Math.max(0.2, strategyResult.confidence * 0.5),
        warnings,
        strategy: "single_message",
      };
    }

    const confidence = adjustConfidence(
      strategyResult.confidence,
      postProcessed.messages.length,
      warnings.length,
      strategyResult.strategy,
    );

    if (strategy.name !== "single_message" && postProcessed.messages.length === 1) {
      warnings.push({
        code: "strategy_ambiguous",
        message: `Selected ${strategy.name} strategy but extraction produced only one message.`,
      });
    }

    if (strategy.name === "single_message") {
      warnings.push({
        code: "fallback_single_message",
        message: "No multi-message pattern detected; treated input as a single message.",
      });
    }

    return {
      messages: postProcessed.messages,
      confidence,
      warnings: [...warnings, ...strategyResult.warnings, ...postProcessed.warnings],
      strategy: strategyResult.strategy,
    };
  } catch (error) {
    const fallbackText = (text ?? "").trim();
    const message = error instanceof Error ? error.message : "Unexpected extraction failure.";

    return {
      messages: fallbackText ? assignMessageIds([fallbackText]) : [],
      confidence: fallbackText ? 0.15 : 0,
      warnings: [
        {
          code: "extraction_error",
          message: "Message extraction failed; preserved raw input.",
          detail: message,
        },
      ],
      strategy: "single_message",
    };
  }
}

function postProcessMessages(messages: ExtractedMessage[]): {
  messages: ExtractedMessage[];
  warnings: ExtractionWarning[];
} {
  const localWarnings: ExtractionWarning[] = [];
  const seen = new Set<string>();
  const kept: string[] = [];

  for (const message of messages) {
    const normalized = message.text.trim();

    if (isEmptyMessage(normalized)) {
      localWarnings.push({
        code: "empty_message_removed",
        message: "Removed an empty message segment.",
        detail: `Discarded message id: ${message.id}`,
      });
      continue;
    }

    const dedupeKey = normalized.toLowerCase();
    if (seen.has(dedupeKey)) {
      localWarnings.push({
        code: "duplicate_message_removed",
        message: "Removed a duplicate message segment.",
        detail: `Duplicate of: "${truncate(normalized, 80)}"`,
      });
      continue;
    }

    seen.add(dedupeKey);
    kept.push(normalized);
  }

  return {
    messages: assignMessageIds(kept),
    warnings: localWarnings,
  };
}

function adjustConfidence(
  baseConfidence: number,
  messageCount: number,
  warningCount: number,
  strategy: MessageExtractionResult["strategy"],
): number {
  let confidence = baseConfidence;

  if (messageCount > 1) {
    confidence += 0.05;
  }

  confidence -= Math.min(0.25, warningCount * 0.03);

  if (strategy === "single_message") {
    confidence = Math.min(confidence, 0.55);
  }

  return Number(Math.max(0, Math.min(1, confidence)).toFixed(2));
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

export type { ExtractedMessage, MessageExtractionResult, ExtractionWarning } from "./types";
