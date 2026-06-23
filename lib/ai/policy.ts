import { HUMAN_REVIEW_CONFIDENCE_THRESHOLD } from "./constants";
import {
  UNCERTAIN_CLASSIFICATION_ACTION,
  UNCERTAIN_CLASSIFICATION_CATEGORY,
  UNCERTAIN_CLASSIFICATION_PRIORITY,
  UNCERTAIN_CLASSIFICATION_SUMMARY,
} from "./guardrails/uncertain-fallback";
import {
  applyPriorityRules,
  normalizeSecondaryCategories,
} from "./priority-policy";
import type { TriageClassification } from "./schemas";

export function enforceTriagePolicy(
  result: TriageClassification,
  messageText = "",
): TriageClassification {
  const confidence = Number(Math.max(0, Math.min(1, result.confidence)).toFixed(2));
  const secondary_categories = normalizeSecondaryCategories(
    result.category,
    result.secondary_categories,
  );

  const normalized: TriageClassification = {
    ...result,
    secondary_categories,
    confidence,
    needs_human: confidence < HUMAN_REVIEW_CONFIDENCE_THRESHOLD ? true : result.needs_human,
    summary: result.summary.trim(),
    suggested_action: result.suggested_action.trim(),
    reasoning: result.reasoning.map((entry) => entry.trim()).filter(Boolean),
  };

  return applyPriorityRules(normalized, messageText);
}

export function createUncertainClassificationFallback(
  message: { id: string },
  confidence?: number,
): TriageClassification {
  const resolvedConfidence =
    typeof confidence === "number" && !Number.isNaN(confidence)
      ? Number(Math.max(0, Math.min(1, confidence)).toFixed(2))
      : 0;

  return {
    id: message.id,
    category: UNCERTAIN_CLASSIFICATION_CATEGORY,
    secondary_categories: [],
    priority: UNCERTAIN_CLASSIFICATION_PRIORITY,
    summary: UNCERTAIN_CLASSIFICATION_SUMMARY,
    suggested_action: UNCERTAIN_CLASSIFICATION_ACTION,
    needs_human: true,
    confidence: resolvedConfidence,
    reasoning: [
      "The model output could not be validated or confidence was below the review threshold.",
      "Automated routing was skipped to avoid misclassification of a complex or ambiguous request.",
    ],
  };
}

export function createFallbackClassification(message: { id: string }): TriageClassification {
  return createUncertainClassificationFallback(message, 0);
}

export function extractConfidence(value: unknown): number | undefined {
  if (!value || typeof value !== "object" || !("confidence" in value)) {
    return undefined;
  }

  const confidence = (value as { confidence: unknown }).confidence;

  if (typeof confidence !== "number" || Number.isNaN(confidence)) {
    return undefined;
  }

  return Number(Math.max(0, Math.min(1, confidence)).toFixed(2));
}

export function shouldUseUncertainClassificationFallback(
  validationValid: boolean,
  confidence: number,
): boolean {
  return !validationValid || confidence < HUMAN_REVIEW_CONFIDENCE_THRESHOLD;
}
