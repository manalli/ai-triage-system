import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { extractMessages } from "./extract-messages";
import { extractionTestCases } from "./test-cases";

type ComparisonRow = {
  field: string;
  expected: string;
  actual: string;
  pass: boolean;
};

function compareTestCase(testCase: (typeof extractionTestCases)[number]) {
  const actual = extractMessages(testCase.input);
  const rows: ComparisonRow[] = [];

  rows.push({
    field: "strategy",
    expected: testCase.expected.strategy,
    actual: actual.strategy,
    pass: actual.strategy === testCase.expected.strategy,
  });

  rows.push({
    field: "messageCount",
    expected: String(testCase.expected.messageCount),
    actual: String(actual.messages.length),
    pass: actual.messages.length === testCase.expected.messageCount,
  });

  rows.push({
    field: "messages",
    expected: JSON.stringify(testCase.expected.messages),
    actual: JSON.stringify(actual.messages.map((message) => message.text)),
    pass:
      JSON.stringify(actual.messages.map((message) => message.text)) ===
      JSON.stringify(testCase.expected.messages),
  });

  const actualWarningCodes = actual.warnings.map((warning) => warning.code).sort();
  const expectedWarningCodes = [...testCase.expected.warningCodes].sort();

  rows.push({
    field: "warningCodes",
    expected: JSON.stringify(expectedWarningCodes),
    actual: JSON.stringify(actualWarningCodes),
    pass: JSON.stringify(actualWarningCodes) === JSON.stringify(expectedWarningCodes),
  });

  if (testCase.expected.minConfidence !== undefined) {
    rows.push({
      field: "minConfidence",
      expected: `>= ${testCase.expected.minConfidence}`,
      actual: String(actual.confidence),
      pass: actual.confidence >= testCase.expected.minConfidence,
    });
  }

  if (testCase.expected.maxConfidence !== undefined) {
    rows.push({
      field: "maxConfidence",
      expected: `<= ${testCase.expected.maxConfidence}`,
      actual: String(actual.confidence),
      pass: actual.confidence <= testCase.expected.maxConfidence,
    });
  }

  rows.push({
    field: "confidence",
    expected: "reported",
    actual: String(actual.confidence),
    pass: actual.confidence >= 0 && actual.confidence <= 1,
  });

  return { actual, rows, pass: rows.every((row) => row.pass) };
}

function printReport(
  testCase: (typeof extractionTestCases)[number],
  comparison: ReturnType<typeof compareTestCase>,
) {
  console.log(`\n${"=".repeat(72)}`);
  console.log(`CASE: ${testCase.name} [${testCase.category}]`);
  console.log(`${"=".repeat(72)}`);
  console.log(`INPUT:\n${testCase.input}\n`);
  console.log(`RESULT: ${comparison.pass ? "PASS" : "FAIL"}`);
  console.log(`${"-".repeat(72)}`);
  console.log(`${"Field".padEnd(18)} ${"Expected".padEnd(28)} Actual`);
  console.log(`${"-".repeat(72)}`);

  for (const row of comparison.rows) {
    const status = row.pass ? "OK" : "X";
    console.log(
      `${status} ${row.field.padEnd(15)} ${truncate(row.expected, 26).padEnd(28)} ${truncate(row.actual, 40)}`,
    );
  }
}

function truncate(value: string, maxLength: number): string {
  if (value.length <= maxLength) {
    return value;
  }

  return `${value.slice(0, maxLength - 3)}...`;
}

describe("extractMessages verification", () => {
  for (const testCase of extractionTestCases) {
    it(`${testCase.category}: ${testCase.name}`, () => {
      const comparison = compareTestCase(testCase);
      printReport(testCase, comparison);

      assert.equal(comparison.actual.strategy, testCase.expected.strategy, "strategy mismatch");
      assert.equal(
        comparison.actual.messages.length,
        testCase.expected.messageCount,
        "message count mismatch",
      );
      assert.deepEqual(
        comparison.actual.messages.map((message) => message.text),
        testCase.expected.messages,
        "messages mismatch",
      );

      const actualWarningCodes = comparison.actual.warnings.map((warning) => warning.code).sort();
      const expectedWarningCodes = [...testCase.expected.warningCodes].sort();
      assert.deepEqual(actualWarningCodes, expectedWarningCodes, "warning codes mismatch");

      if (testCase.expected.minConfidence !== undefined) {
        assert.ok(
          comparison.actual.confidence >= testCase.expected.minConfidence,
          `confidence ${comparison.actual.confidence} below minimum ${testCase.expected.minConfidence}`,
        );
      }

      if (testCase.expected.maxConfidence !== undefined) {
        assert.ok(
          comparison.actual.confidence <= testCase.expected.maxConfidence,
          `confidence ${comparison.actual.confidence} above maximum ${testCase.expected.maxConfidence}`,
        );
      }
    });
  }
});

export { compareTestCase, printReport };
