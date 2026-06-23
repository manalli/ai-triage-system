import {
  createUncertainClassificationFallback,
  enforceTriagePolicy,
  extractConfidence,
  shouldUseUncertainClassificationFallback,
} from "../policy";
import type { TriageClassification, TriageMessage } from "../schemas";
import { HUMAN_REVIEW_CONFIDENCE_THRESHOLD } from "../constants";
import { applyInjectionGuardrails, detectPromptInjection } from "./prompt-injection";
import { validateTriageClassification } from "./validate-output";

export type GuardrailApplicationResult = {
  classification: TriageClassification;
  usedFallback: boolean;
  injection: ReturnType<typeof detectPromptInjection>;
  validationErrors: string[];
};

export function applyGuardrails(
  message: TriageMessage,
  rawResult: TriageClassification | undefined,
): GuardrailApplicationResult {
  const injection = detectPromptInjection(message.text);

  if (!rawResult) {
    return {
      classification: createUncertainClassificationFallback(message, 0),
      usedFallback: true,
      injection,
      validationErrors: ["Model response missing classification for this message id."],
    };
  }

  const validation = validateTriageClassification({
    ...rawResult,
    id: message.id,
  });

  const extractedConfidence = extractConfidence(rawResult) ?? validation.data?.confidence ?? 0;

  if (shouldUseUncertainClassificationFallback(validation.valid, extractedConfidence)) {
    return {
      classification: createUncertainClassificationFallback(message, extractedConfidence),
      usedFallback: true,
      injection,
      validationErrors: validation.valid
        ? [`Confidence ${extractedConfidence} is below ${HUMAN_REVIEW_CONFIDENCE_THRESHOLD}.`]
        : validation.errors,
    };
  }

  const base = validation.data!;
  const injectionAdjustment = applyInjectionGuardrails(base.confidence, injection);

  const adjustedConfidence = injectionAdjustment.confidence;
  if (adjustedConfidence < HUMAN_REVIEW_CONFIDENCE_THRESHOLD) {
    return {
      classification: createUncertainClassificationFallback(message, adjustedConfidence),
      usedFallback: true,
      injection,
      validationErrors: ["Prompt injection lowered confidence below review threshold."],
    };
  }

  const guarded = enforceTriagePolicy(
    {
      ...base,
      confidence: adjustedConfidence,
      needs_human: base.needs_human || injectionAdjustment.needsHuman,
    },
    message.text,
  );

  return {
    classification: guarded,
    usedFallback: false,
    injection,
    validationErrors: [],
  };
}

export { detectPromptInjection, applyInjectionGuardrails } from "./prompt-injection";
export { validateTriageClassification } from "./validate-output";
