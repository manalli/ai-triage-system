import type { TriageClassification } from "./schemas";

export type TriageOutput = {
  category: TriageClassification["category"];
  secondary_categories: TriageClassification["secondary_categories"];
  priority: TriageClassification["priority"];
  summary: string;
  suggested_action: string;
  needs_human: boolean;
  confidence: number;
  reasoning: TriageClassification["reasoning"];
};

export function toTriageOutput(result: TriageClassification): TriageOutput {
  return {
    category: result.category,
    secondary_categories: result.secondary_categories,
    priority: result.priority,
    summary: result.summary,
    suggested_action: result.suggested_action,
    needs_human: result.needs_human,
    confidence: result.confidence,
    reasoning: result.reasoning,
  };
}
