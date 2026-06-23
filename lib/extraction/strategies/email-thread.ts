import { assignMessageIds } from "../assign-ids";
import type { ExtractionStrategyResult } from "../types";
import type { ExtractionStrategy } from "./types";

const EMAIL_HEADER_PATTERN =
  /^(?:From|To|Cc|Bcc|Subject|Date|Sent|Reply-To)\s*:/im;

const EMAIL_SPLIT_PATTERNS = [
  /\n-{2,}\s*Original Message\s*-{2,}\s*\n/i,
  /\n-{5,}\s*\n/,
  /\nOn .+ wrote:\s*\n/i,
  /\n_{5,}\n/,
  /\n(?:From|De)\s*:\s*.+\n(?:Sent|Date)\s*:/i,
];

function splitEmailThread(text: string): string[] {
  for (const pattern of EMAIL_SPLIT_PATTERNS) {
    const parts = text.split(pattern).map((part) => part.trim()).filter(Boolean);
    if (parts.length > 1) {
      return parts;
    }
  }

  const headerMatches = [...text.matchAll(/\n(?=(?:From|To|Subject|Date)\s*:)/gi)];
  if (headerMatches.length > 0) {
    const indices = headerMatches.map((match) => match.index ?? 0);
    const chunks: string[] = [];
    let start = 0;

    for (const index of indices) {
      if (index > start) {
        chunks.push(text.slice(start, index).trim());
      }
      start = index + 1;
    }

    chunks.push(text.slice(start).trim());
    const filtered = chunks.filter(Boolean);
    if (filtered.length > 1) {
      return filtered;
    }
  }

  return [text];
}

function scoreEmailThread(text: string): number {
  let score = 0;

  if (EMAIL_HEADER_PATTERN.test(text)) {
    score += 0.35;
  }

  for (const pattern of EMAIL_SPLIT_PATTERNS) {
    if (pattern.test(text)) {
      score += 0.3;
    }
  }

  const headerCount = (text.match(/^(?:From|To|Subject|Date|Sent)\s*:/gim) ?? []).length;
  if (headerCount >= 2) {
    score += 0.2;
  }

  const replyQuoteCount = (text.match(/^>/gm) ?? []).length;
  if (replyQuoteCount > 0) {
    score += Math.min(0.15, replyQuoteCount * 0.02);
  }

  return Math.min(score, 1);
}

function stripEmailHeaders(message: string): string {
  const lines = message.split("\n");
  let bodyStart = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^(?:From|To|Cc|Bcc|Subject|Date|Sent|Reply-To)\s*:/i.test(line)) {
      bodyStart = index + 1;
      continue;
    }

    if (bodyStart > 0 && line.trim() === "") {
      bodyStart = index + 1;
      break;
    }

    if (bodyStart === 0) {
      break;
    }
  }

  const body = lines.slice(bodyStart).join("\n").replace(/^>+\s?/gm, "").trim();
  return body || message.trim();
}

export const emailThreadStrategy: ExtractionStrategy = {
  name: "email_thread",
  extract(text: string): ExtractionStrategyResult {
    const matchScore = scoreEmailThread(text);
    const rawParts = splitEmailThread(text);
    const messages = assignMessageIds(
      rawParts.map(stripEmailHeaders).filter((part) => part.trim().length > 0),
    );

    const confidence =
      messages.length > 1
        ? Math.min(0.95, 0.55 + matchScore * 0.4)
        : Math.min(0.75, 0.35 + matchScore * 0.4);

    return {
      messages,
      confidence,
      warnings: [],
      strategy: "email_thread",
    };
  },
};

export function detectEmailThreadScore(text: string): number {
  return scoreEmailThread(text);
}
