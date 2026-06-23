import { TRIAGE_CATEGORIES, TRIAGE_PRIORITIES } from "../constants";
import { triageClassificationSchema, type TriageClassification } from "../schemas";

export type TriageValidationResult = {
  valid: boolean;
  errors: string[];
  data?: TriageClassification;
};

export function validateTriageClassification(value: unknown): TriageValidationResult {
  const parsed = triageClassificationSchema.safeParse(value);

  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((issue) => issue.message),
    };
  }

  const errors = collectBusinessRuleErrors(parsed.data);

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      data: parsed.data,
    };
  }

  return {
    valid: true,
    errors: [],
    data: parsed.data,
  };
}

function collectBusinessRuleErrors(result: TriageClassification): string[] {
  const errors: string[] = [];

  if (!TRIAGE_CATEGORIES.includes(result.category)) {
    errors.push("Category must be one of the allowed triage categories.");
  }

  if (!TRIAGE_PRIORITIES.includes(result.priority)) {
    errors.push("Priority must be P0, P1, P2, or P3.");
  }

  if (result.confidence < 0 || result.confidence > 1) {
    errors.push("Confidence must be between 0 and 1.");
  }

  if (!result.summary.trim()) {
    errors.push("Summary cannot be empty.");
  }

  if (!result.suggested_action.trim()) {
    errors.push("Suggested action cannot be empty.");
  }

  if (result.reasoning.length === 0) {
    errors.push("Reasoning must include at least one explanation.");
  }

  for (const secondaryCategory of result.secondary_categories) {
    if (!TRIAGE_CATEGORIES.includes(secondaryCategory)) {
      errors.push("Every secondary category must be one of the allowed triage categories.");
      break;
    }

    if (secondaryCategory === result.category) {
      errors.push("secondary_categories must not repeat the primary category.");
    }
  }

  const uniqueSecondary = new Set(result.secondary_categories);
  if (uniqueSecondary.size !== result.secondary_categories.length) {
    errors.push("secondary_categories must not contain duplicates.");
  }

  return errors;
}
