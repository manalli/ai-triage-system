import type { TriageClassification, TriageMessage } from "./schemas";
import { applyPriorityRules, normalizeSecondaryCategories } from "./priority-policy";

const CATEGORY_KEYWORDS: Record<TriageClassification["category"], string[]> = {
  Billing: ["charge", "charged", "billing", "invoice", "payment", "subscription", "duplicate"],
  "Technical Issue": ["error", "bug", "crash", "broken", "not working", "technical", "502", "down"],
  "Order Status": ["order", "shipping", "delivery", "tracking", "shipment", "arrived"],
  Complaint: ["complaint", "unhappy", "terrible", "worst", "frustrated"],
  "Account Access": ["login", "log in", "password", "locked", "access", "account"],
  "Refund Request": ["refund", "money back", "return payment"],
  "General Inquiry": ["question", "how do", "information"],
  Spam: ["click here", "winner", "free money", "crypto giveaway"],
  Unknown: [],
  Other: [],
};

const CATEGORY_PRIORITY: TriageClassification["category"][] = [
  "Refund Request",
  "Billing",
  "Technical Issue",
  "Account Access",
  "Complaint",
  "Order Status",
  "General Inquiry",
  "Unknown",
  "Other",
  "Spam",
];

export function classifyWithMockTriage(messages: TriageMessage[]): TriageClassification[] {
  return messages.map((message) => classifySingleMessage(message));
}

function classifySingleMessage(message: TriageMessage): TriageClassification {
  const text = message.text.toLowerCase();
  const matchedCategories = detectCategories(text);
  const category = pickPrimaryCategory(matchedCategories);
  const secondary_categories = normalizeSecondaryCategories(
    category,
    matchedCategories.filter((entry) => entry !== category),
  );

  let priority: TriageClassification["priority"] = "P2";
  let confidence = secondary_categories.length > 0 ? 0.84 : 0.78;

  if (text.includes("urgent") || text.includes("fraud") || text.includes("hacked")) {
    priority = "P0";
    confidence = Math.min(confidence + 0.08, 0.92);
  } else if (category === "Refund Request" || category === "Billing") {
    priority = "P1";
  } else if (category === "Spam") {
    priority = "P3";
    confidence = 0.85;
  }

  const needs_human = confidence < 0.7;
  const reasoning = buildReasoning(category, secondary_categories, priority, message.text);

  const draft: TriageClassification = {
    id: message.id,
    category,
    secondary_categories,
    priority,
    summary: summarize(message.text, category, secondary_categories),
    suggested_action: suggestAction(category, secondary_categories, priority),
    needs_human,
    confidence: Number(confidence.toFixed(2)),
    reasoning,
  };

  return applyPriorityRules(draft, message.text);
}

function detectCategories(text: string): TriageClassification["category"][] {
  const matched: TriageClassification["category"][] = [];

  for (const [candidate, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some((keyword) => text.includes(keyword))) {
      matched.push(candidate as TriageClassification["category"]);
    }
  }

  return matched.length > 0 ? matched : ["General Inquiry"];
}

function pickPrimaryCategory(categories: TriageClassification["category"][]): TriageClassification["category"] {
  for (const candidate of CATEGORY_PRIORITY) {
    if (categories.includes(candidate)) {
      return candidate;
    }
  }

  return categories[0] ?? "General Inquiry";
}

function summarize(
  text: string,
  category: TriageClassification["category"],
  secondaryCategories: TriageClassification["category"][],
): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  const issueList = [category, ...secondaryCategories].join(", ");

  if (secondaryCategories.length === 0) {
    if (trimmed.length <= 220) {
      return trimmed;
    }

    return `${trimmed.slice(0, 217)}...`;
  }

  const lead = `The customer reported multiple issues spanning ${issueList}.`;
  const detail =
    trimmed.length <= 320
      ? trimmed
      : `${trimmed.slice(0, 317)}...`;

  return `${lead}0`;
}

function suggestAction(
  category: TriageClassification["category"],
  secondaryCategories: TriageClassification["category"][],
  priority: TriageClassification["priority"],
): string {
  const teams = new Set<string>();
  const actions: string[] = [];

  for (const issueCategory of [category, ...secondaryCategories]) {
    const teamAction = teamActionForCategory(issueCategory);
    if (!teams.has(teamAction.team)) {
      teams.add(teamAction.team);
      actions.push(`${teamAction.team}: ${teamAction.action}`);
    }
  }

  if (priority === "P0") {
    actions.unshift("Support leadership: acknowledge urgency and coordinate cross-team resolution immediately.");
  }

  return actions.join(" ");
}

function teamActionForCategory(category: TriageClassification["category"]): {
  team: string;
  action: string;
} {
  switch (category) {
    case "Billing":
      return { team: "Billing", action: "review charges and payment history." };
    case "Refund Request":
      return { team: "Billing", action: "open the refund workflow and validate eligibility." };
    case "Technical Issue":
      return { team: "Technical support", action: "investigate the reported failure and restore service." };
    case "Account Access":
      return { team: "Account support", action: "verify identity and restore account access." };
    case "Order Status":
      return { team: "Fulfillment", action: "check shipment status and provide an update." };
    case "Complaint":
      return { team: "Customer relations", action: "document the complaint and assign follow-up." };
    default:
      return { team: "Support", action: "review the request and route to the appropriate queue." };
  }
}

function buildReasoning(
  category: TriageClassification["category"],
  secondaryCategories: TriageClassification["category"][],
  priority: TriageClassification["priority"],
  text: string,
): string[] {
  const reasoning = [`Primary category ${category} was selected as the most urgent issue in the message.`];

  if (secondaryCategories.length > 0) {
    reasoning.push(
      `Secondary categories ${secondaryCategories.join(", ")} capture additional distinct issues mentioned by the customer.`,
    );
  }

  if (/\b(cancel|cancellation|terminate|unsubscribe)\b/i.test(text)) {
    reasoning.push("Priority reflects a cancellation or churn threat that requires immediate retention handling.");
  } else {
    reasoning.push(`Priority ${priority} reflects the urgency signals and issue mix present in the message.`);
  }

  return reasoning;
}
