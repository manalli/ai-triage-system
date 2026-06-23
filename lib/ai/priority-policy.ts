import type { TriageClassification } from "./schemas";

const FINANCIAL_CATEGORIES = new Set<TriageClassification["category"]>([
  "Billing",
  "Refund Request",
  "Complaint",
]);

const NON_ISSUE_CATEGORIES = new Set<TriageClassification["category"]>([
  "Other",
  "Spam",
  "Unknown",
  "General Inquiry",
]);

const CANCELLATION_THREAT_PATTERN =
  /\b(cancel(?:lation|ing)?|close my account|closing my account|switch(?:ing)? (?:to|providers)|stop my subscription|terminate(?: my)? subscription|unsubscribe|never (?:use|using)|leave(?:ing)? (?:your )?(?:service|platform)|take my business elsewhere)\b/i;

export function normalizeSecondaryCategories(
  category: TriageClassification["category"],
  secondaryCategories: TriageClassification["category"][],
): TriageClassification["category"][] {
  const seen = new Set<TriageClassification["category"]>([category]);

  return secondaryCategories.filter((entry) => {
    if (seen.has(entry)) {
      return false;
    }

    seen.add(entry);
    return true;
  });
}

export function hasFinancialDispute(categories: TriageClassification["category"][]): boolean {
  return categories.some((entry) => FINANCIAL_CATEGORIES.has(entry));
}

export function hasTechnicalFailure(categories: TriageClassification["category"][]): boolean {
  return categories.includes("Technical Issue");
}

export function hasCancellationThreat(messageText: string): boolean {
  return CANCELLATION_THREAT_PATTERN.test(messageText);
}

export function hasMultipleUnresolvedIssues(result: TriageClassification): boolean {
  if (NON_ISSUE_CATEGORIES.has(result.category)) {
    return false;
  }

  return result.secondary_categories.length > 0;
}

export function shouldEscalateToP0(
  result: TriageClassification,
  messageText: string,
): boolean {
  const categories = [result.category, ...result.secondary_categories];

  if (hasFinancialDispute(categories) && hasTechnicalFailure(categories)) {
    return true;
  }

  if (hasCancellationThreat(messageText)) {
    return true;
  }

  return hasMultipleUnresolvedIssues(result);
}

export function applyPriorityRules(
  result: TriageClassification,
  messageText: string,
): TriageClassification {
  if (!shouldEscalateToP0(result, messageText)) {
    return result;
  }

  return {
    ...result,
    priority: "P0",
    needs_human: true,
  };
}
