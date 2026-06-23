import { extractMessages } from "../lib/extraction/extract-messages";

const cases = [
  {
    name: "single message",
    text: "I was charged twice for my subscription.",
  },
  {
    name: "chat transcript",
    text: `Customer: Hi, my order never arrived.
Agent: Sorry to hear that. Can you share your order ID?
Customer: It is #4521.`,
  },
  {
    name: "email thread",
    text: `From: alice@example.com
Subject: Refund request
Date: Mon, 12 May 2025 10:00:00 -0400

Please refund my last payment.

-----Original Message-----
From: support@example.com
Subject: Re: Refund request

We are reviewing your case.`,
  },
  {
    name: "support log",
    text: `[2025-05-12 10:00:01] Customer reported duplicate charge
[2025-05-12 10:01:14] Agent assigned ticket #991
Ticket #991 - Escalated to billing team`,
  },
  {
    name: "html content",
    text: "<p>Hello</p><p>   Need   help with   billing</p>",
  },
  {
    name: "empty after sanitize",
    text: "   \n\n   ",
  },
];

for (const testCase of cases) {
  const result = extractMessages(testCase.text);
  console.log(
    JSON.stringify({
      case: testCase.name,
      strategy: result.strategy,
      confidence: result.confidence,
      messageCount: result.messages.length,
      messages: result.messages,
      warnings: result.warnings.map((warning) => warning.code),
    }),
  );
}
