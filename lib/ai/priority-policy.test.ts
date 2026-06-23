import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyPriorityRules,
  hasCancellationThreat,
  hasMultipleUnresolvedIssues,
  normalizeSecondaryCategories,
  shouldEscalateToP0,
} from "./priority-policy";
import type { TriageClassification } from "./schemas";

function buildClassification(
  overrides: Partial<TriageClassification> = {},
): TriageClassification {
  return {
    id: "msg-1",
    category: "Billing",
    secondary_categories: [],
    priority: "P2",
    summary: "Customer reported a billing issue.",
    suggested_action: "Review billing history.",
    needs_human: false,
    confidence: 0.86,
    reasoning: ["Billing keywords were present in the message."],
    ...overrides,
  };
}

describe("normalizeSecondaryCategories", () => {
  it("removes duplicates and the primary category", () => {
    const normalized = normalizeSecondaryCategories("Billing", [
      "Billing",
      "Technical Issue",
      "Technical Issue",
      "Refund Request",
    ]);

    assert.deepEqual(normalized, ["Technical Issue", "Refund Request"]);
  });
});

describe("shouldEscalateToP0", () => {
  it("escalates financial dispute combined with technical failure", () => {
    const result = buildClassification({
      category: "Billing",
      secondary_categories: ["Technical Issue"],
    });

    assert.equal(shouldEscalateToP0(result, "I was charged twice and the app keeps crashing."), true);
  });

  it("escalates cancellation threats", () => {
    const result = buildClassification({ category: "Complaint" });

    assert.equal(
      shouldEscalateToP0(result, "If this is not fixed today I will cancel my subscription."),
      true,
    );
  });

  it("escalates multiple unresolved issues", () => {
    const result = buildClassification({
      category: "Order Status",
      secondary_categories: ["Refund Request"],
    });

    assert.equal(shouldEscalateToP0(result, "My order is late and I want a refund."), true);
  });
});

describe("applyPriorityRules", () => {
  it("upgrades priority to P0 and requires human review", () => {
    const result = applyPriorityRules(
      buildClassification({
        category: "Billing",
        secondary_categories: ["Technical Issue"],
        priority: "P2",
        needs_human: false,
      }),
      "Duplicate charge and dashboard error 502.",
    );

    assert.equal(result.priority, "P0");
    assert.equal(result.needs_human, true);
  });
});

describe("priority signal helpers", () => {
  it("detects cancellation threats", () => {
    assert.equal(hasCancellationThreat("I am switching providers if this continues."), true);
    assert.equal(hasCancellationThreat("Please update my shipping address."), false);
  });

  it("detects multiple unresolved issues", () => {
    assert.equal(
      hasMultipleUnresolvedIssues(
        buildClassification({
          category: "Billing",
          secondary_categories: ["Technical Issue"],
        }),
      ),
      true,
    );

    assert.equal(
      hasMultipleUnresolvedIssues(
        buildClassification({
          category: "Other",
          secondary_categories: ["Billing"],
        }),
      ),
      false,
    );
  });
});
