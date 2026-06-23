import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { enforceTriagePolicy } from "./policy";
import { isRetryableTriageError, withRetry } from "./retry";
import { triageBatchResponseSchema } from "./schemas";
import { safeJsonParse } from "./safe-json-parse";
import { TimeoutError, withTimeout } from "./timeout";
import { toTriageOutput } from "./output";

describe("safeJsonParse", () => {
  it("parses fenced JSON and validates schema", () => {
    const raw = `\`\`\`json
{"results":[{"id":"msg-1","category":"Billing","secondary_categories":["Refund Request"],"priority":"P2","summary":"Customer asked about a duplicate charge and requested a refund review.","suggested_action":"Billing: review charges. Billing: validate refund eligibility.","needs_human":false,"confidence":0.82,"reasoning":["Billing is the primary issue.","Refund Request is secondary because a refund was requested."]}]}
\`\`\``;

    const result = safeJsonParse(raw, triageBatchResponseSchema);
    assert.equal(result.success, true);

    if (result.success) {
      assert.equal(result.data.results[0]?.category, "Billing");
    }
  });

  it("returns failure for invalid JSON", () => {
    const result = safeJsonParse("{not-json", triageBatchResponseSchema);
    assert.equal(result.success, false);
  });
});

describe("enforceTriagePolicy", () => {
  it("forces needs_human when confidence is below 0.7", () => {
    const result = enforceTriagePolicy({
      id: "msg-1",
      category: "General Inquiry",
      secondary_categories: [],
      priority: "P3",
      summary: "Customer asked a general question.",
      suggested_action: "Send FAQ link.",
      needs_human: false,
      confidence: 0.55,
      reasoning: ["The message appears to be a general question."],
    });

    assert.equal(result.needs_human, true);
    assert.equal(result.confidence, 0.55);
  });

  it("preserves needs_human false when confidence is high enough", () => {
    const result = enforceTriagePolicy({
      id: "msg-2",
      category: "Refund Request",
      secondary_categories: [],
      priority: "P1",
      summary: "Customer requested a refund.",
      suggested_action: "Open refund workflow.",
      needs_human: false,
      confidence: 0.91,
      reasoning: ["The customer explicitly requested a refund."],
    });

    assert.equal(result.needs_human, false);
    assert.equal(result.confidence, 0.91);
  });
});

describe("withTimeout", () => {
  it("rejects when operation exceeds timeout", async () => {
    await assert.rejects(
      withTimeout(new Promise((resolve) => setTimeout(resolve, 50)), 10, "slow operation"),
      TimeoutError,
    );
  });
});

describe("withRetry", () => {
  it("retries retryable errors once", async () => {
    let attempts = 0;

    const value = await withRetry(
      async () => {
        attempts += 1;
        if (attempts === 1) {
          throw new Error("Invalid triage JSON: missing field");
        }
        return "ok";
      },
      { maxAttempts: 2, shouldRetry: isRetryableTriageError },
    );

    assert.equal(value, "ok");
    assert.equal(attempts, 2);
  });
});

describe("toTriageOutput", () => {
  it("strips id from classification output", () => {
    const output = toTriageOutput({
      id: "msg-1",
      category: "Billing",
      secondary_categories: ["Refund Request"],
      priority: "P2",
      summary: "Duplicate charge reported.",
      suggested_action: "Review billing history.",
      needs_human: false,
      confidence: 0.88,
      reasoning: ["Duplicate charge language was present."],
    });

    assert.deepEqual(output, {
      category: "Billing",
      secondary_categories: ["Refund Request"],
      priority: "P2",
      summary: "Duplicate charge reported.",
      suggested_action: "Review billing history.",
      needs_human: false,
      confidence: 0.88,
      reasoning: ["Duplicate charge language was present."],
    });
  });
});
