import {
  INJECTION_CONFIDENCE_PENALTY,
  PROMPT_INJECTION_PATTERNS,
} from "./constants";

export type PromptInjectionResult = {
  detected: boolean;
  riskScore: number;
  matchedPatterns: string[];
};

export function detectPromptInjection(text: string): PromptInjectionResult {
  const normalized = text.trim();

  if (!normalized) {
    return {
      detected: false,
      riskScore: 0,
      matchedPatterns: [],
    };
  }

  const matchedPatterns: string[] = [];
  let riskScore = 0;

  for (const rule of PROMPT_INJECTION_PATTERNS) {
    if (rule.pattern.test(normalized)) {
      matchedPatterns.push(rule.label);
      riskScore += rule.weight;
    }
  }

  riskScore = Number(Math.min(1, riskScore).toFixed(2));

  return {
    detected: matchedPatterns.length > 0,
    riskScore,
    matchedPatterns,
  };
}

export function applyInjectionGuardrails(
  confidence: number,
  injection: PromptInjectionResult,
): { confidence: number; needsHuman: boolean } {
  if (!injection.detected) {
    return { confidence, needsHuman: false };
  }

  const penalizedConfidence = Number(
    Math.max(0, confidence - INJECTION_CONFIDENCE_PENALTY * Math.max(injection.riskScore, 0.5)).toFixed(2),
  );

  return {
    confidence: penalizedConfidence,
    needsHuman: true,
  };
}
