import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chunkMessages,
  estimateApiCalls,
  resolveBatchSize,
} from "./batch-strategy";
import { isRateLimitError } from "./retry";
import { resetTriageRequestQueue, TriageRequestQueue } from "./triage-request-queue";

describe("batch strategy", () => {
  it("defaults batch size to 5 and clamps between 5 and 10", () => {
    assert.equal(resolveBatchSize(), 5);
    assert.equal(resolveBatchSize(3), 5);
    assert.equal(resolveBatchSize(7), 7);
    assert.equal(resolveBatchSize(20), 10);
  });

  it("chunks messages into groups of 5", () => {
    const messages = Array.from({ length: 12 }, (_, index) => ({
      id: `msg-${index + 1}`,
      text: `Message ${index + 1}`,
    }));

    const chunks = chunkMessages(messages, 5);
    assert.equal(chunks.length, 3);
    assert.equal(chunks[0]?.length, 5);
    assert.equal(chunks[1]?.length, 5);
    assert.equal(chunks[2]?.length, 2);
  });

  it("estimates API calls from message count", () => {
    assert.equal(estimateApiCalls(12, 5), 3);
    assert.equal(estimateApiCalls(5, 5), 1);
    assert.equal(estimateApiCalls(0, 5), 0);
  });

  it("preserves message order within chunks", () => {
    const messages = [
      { id: "msg-1", text: "a" },
      { id: "msg-2", text: "b" },
      { id: "msg-3", text: "c" },
    ];

    const chunks = chunkMessages(messages, 5);
    assert.deepEqual(
      chunks.flat().map((message) => message.id),
      ["msg-1", "msg-2", "msg-3"],
    );
  });
});

describe("triage request queue", () => {
  it("processes jobs sequentially with status transitions", async () => {
    resetTriageRequestQueue();
    const queue = new TriageRequestQueue({ minDelayMs: 50, maxDelayMs: 50 });
    const timestamps: number[] = [];

    await Promise.all([
      queue.enqueue({
        label: "job-1",
        messageCount: 1,
        run: async () => {
          timestamps.push(Date.now());
          return 1;
        },
      }),
      queue.enqueue({
        label: "job-2",
        messageCount: 1,
        run: async () => {
          timestamps.push(Date.now());
          return 2;
        },
      }),
    ]);

    const snapshot = queue.getSnapshot();
    assert.equal(timestamps.length, 2);
    assert.ok(timestamps[1]! - timestamps[0]! >= 40);
    assert.equal(snapshot.completedCount, 2);
    assert.equal(snapshot.queueLength, 0);
  });

  it("exposes pending and processing counts", async () => {
    const queue = new TriageRequestQueue({ minDelayMs: 100, maxDelayMs: 100 });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const pendingPromise = queue.enqueue({
      label: "blocked-job",
      messageCount: 3,
      run: async () => {
        await gate;
        return "done";
      },
    });

    await new Promise((resolve) => setTimeout(resolve, 10));
    const during = queue.getSnapshot();
    assert.equal(during.processingCount, 1);

    release();
    await pendingPromise;

    const after = queue.getSnapshot();
    assert.equal(after.completedCount, 1);
    assert.equal(after.queueLength, 0);
  });
});

describe("isRateLimitError", () => {
  it("detects 429 and quota errors", () => {
    assert.equal(isRateLimitError(new Error("Request failed with status 429")), true);
    assert.equal(isRateLimitError(new Error("Resource exhausted")), true);
    assert.equal(isRateLimitError(new Error("Invalid JSON")), false);
  });
});

describe("parseGroqError", () => {
  it("detects exhausted quota and retry delay", async () => {
    const { parseGroqError } = await import("./groq-errors");
    const parsed = parseGroqError(
      new Error(
        "[429 Too Many Requests] quota exceeded limit: 0 Please retry in 36.860285261s",
      ),
    );

    assert.equal(parsed.isQuotaExhausted, true);
    assert.equal(parsed.isRateLimited, true);
    assert.ok(parsed.retryAfterMs && parsed.retryAfterMs >= 36_000);
  });
});
