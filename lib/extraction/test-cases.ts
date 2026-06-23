import type { ExtractionStrategyName } from "./types";

export type ExtractionTestCase = {
  name: string;
  category: "single" | "multi" | "noisy" | "email_chat";
  input: string;
  expected: {
    strategy: ExtractionStrategyName;
    messageCount: number;
    messages: string[];
    warningCodes: string[];
    minConfidence?: number;
    maxConfidence?: number;
  };
};

export const extractionTestCases: ExtractionTestCase[] = [
  {
    name: "plain single sentence",
    category: "single",
    input: "I was charged twice for my subscription.",
    expected: {
      strategy: "single_message",
      messageCount: 1,
      messages: ["I was charged twice for my subscription."],
      warningCodes: ["fallback_single_message"],
      minConfidence: 0.4,
      maxConfidence: 0.55,
    },
  },
  {
    name: "single paragraph without delimiters",
    category: "single",
    input: "Hello support team. My account is locked and I cannot reset my password.",
    expected: {
      strategy: "single_message",
      messageCount: 1,
      messages: [
        "Hello support team. My account is locked and I cannot reset my password.",
      ],
      warningCodes: ["fallback_single_message"],
      minConfidence: 0.4,
      maxConfidence: 0.55,
    },
  },
  {
    name: "support log multi-message document",
    category: "multi",
    input: `[2025-05-12 10:00:01] Customer reported duplicate charge
[2025-05-12 10:01:14] Agent assigned ticket #991
Ticket #991 - Escalated to billing team`,
    expected: {
      strategy: "support_log",
      messageCount: 3,
      messages: [
        "Customer reported duplicate charge",
        "Agent assigned ticket #991",
        "Escalated to billing team",
      ],
      warningCodes: [],
      minConfidence: 0.85,
    },
  },
  {
    name: "numbered multi-message document",
    category: "multi",
    input: `Message 1: First inquiry about shipping delay.
Message 2: Follow-up after 3 days with no response.
Message 3: Request to cancel the order.`,
    expected: {
      strategy: "chat_transcript",
      messageCount: 3,
      messages: [
        "Message 1: First inquiry about shipping delay.",
        "Message 2: Follow-up after 3 days with no response.",
        "Message 3: Request to cancel the order.",
      ],
      warningCodes: [],
      minConfidence: 0.85,
    },
  },
  {
    name: "html tags and extra whitespace",
    category: "noisy",
    input: "<p>Hello</p><p>   Need   help with   billing</p>",
    expected: {
      strategy: "single_message",
      messageCount: 1,
      messages: ["Hello Need help with billing"],
      warningCodes: ["html_removed", "whitespace_normalized", "fallback_single_message"],
      minConfidence: 0.35,
      maxConfidence: 0.55,
    },
  },
  {
    name: "duplicate lines and blank rows",
    category: "noisy",
    input: `Customer: Where is my refund?

Customer: Where is my refund?

Agent:   We   are   checking   now.`,
    expected: {
      strategy: "chat_transcript",
      messageCount: 2,
      messages: ["Customer: Where is my refund?", "Agent: We are checking now."],
      warningCodes: ["whitespace_normalized", "duplicate_message_removed"],
      minConfidence: 0.7,
    },
  },
  {
    name: "whitespace-only input",
    category: "noisy",
    input: "   \n\n   \t  ",
    expected: {
      strategy: "single_message",
      messageCount: 0,
      messages: [],
      warningCodes: ["input_empty"],
      maxConfidence: 0,
    },
  },
  {
    name: "email thread with original message separator",
    category: "email_chat",
    input: `From: alice@example.com
Subject: Refund request
Date: Mon, 12 May 2025 10:00:00 -0400

Please refund my last payment.

-----Original Message-----
From: support@example.com
Subject: Re: Refund request

We are reviewing your case.`,
    expected: {
      strategy: "email_thread",
      messageCount: 2,
      messages: ["Please refund my last payment.", "We are reviewing your case."],
      warningCodes: [],
      minConfidence: 0.85,
    },
  },
  {
    name: "chat transcript with speaker turns",
    category: "email_chat",
    input: `Customer: Hi, my order never arrived.
Agent: Sorry to hear that. Can you share your order ID?
Customer: It is #4521.`,
    expected: {
      strategy: "chat_transcript",
      messageCount: 3,
      messages: [
        "Customer: Hi, my order never arrived.",
        "Agent: Sorry to hear that. Can you share your order ID?",
        "Customer: It is #4521.",
      ],
      warningCodes: [],
      minConfidence: 0.85,
    },
  },
  {
    name: "timestamped chat lines",
    category: "email_chat",
    input: `[10:01 AM] Customer: Payment failed at checkout.
[10:02 AM] Agent: Please try a different card.
[10:03 AM] Customer: That worked, thanks!`,
    expected: {
      strategy: "chat_transcript",
      messageCount: 3,
      messages: [
        "Customer: Payment failed at checkout.",
        "Agent: Please try a different card.",
        "Customer: That worked, thanks!",
      ],
      warningCodes: [],
      minConfidence: 0.85,
    },
  },
];
