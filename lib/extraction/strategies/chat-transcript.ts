import { assignMessageIds } from "../assign-ids";
import type { ExtractionStrategyResult } from "../types";
import type { ExtractionStrategy } from "./types";

const CHAT_LINE_PATTERNS = [
  /^\[\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?\]\s*(.+?)\s*:\s*(.+)$/i,
  /^\((\d{1,2}:\d{2}(?::\d{2})?)\)\s*(.+?)\s*:\s*(.+)$/i,
  /^(\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—]\s*(.+?)\s*:\s*(.+)$/i,
  /^(.{1,40}?)\s*:\s*(.+)$/,
];

function parseChatLines(text: string): string[] {
  const lines = text.split("\n");
  const messages: string[] = [];
  let currentSpeaker = "";
  let currentText = "";

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (currentText.trim()) {
        messages.push(formatChatMessage(currentSpeaker, currentText));
        currentSpeaker = "";
        currentText = "";
      }
      continue;
    }

    const matched = matchChatLine(trimmed);
    if (matched) {
      if (currentText.trim()) {
        messages.push(formatChatMessage(currentSpeaker, currentText));
      }
      currentSpeaker = matched.speaker;
      currentText = matched.content;
      continue;
    }

    currentText = currentText ? `${currentText}\n${trimmed}` : trimmed;
  }

  if (currentText.trim()) {
    messages.push(formatChatMessage(currentSpeaker, currentText));
  }

  return messages.filter(Boolean);
}

function matchChatLine(line: string): { speaker: string; content: string } | null {
  for (const pattern of CHAT_LINE_PATTERNS) {
    const match = line.match(pattern);
    if (!match) {
      continue;
    }

    if (pattern === CHAT_LINE_PATTERNS[3]) {
      const speaker = match[1]?.trim() ?? "";
      const content = match[2]?.trim() ?? "";

      if (!speaker || !content || isLikelyNotSpeaker(speaker)) {
        continue;
      }

      return { speaker, content };
    }

    const speaker = match[match.length - 2]?.trim() ?? "";
    const content = match[match.length - 1]?.trim() ?? "";
    if (speaker && content) {
      return { speaker, content };
    }
  }

  return null;
}

function isLikelyNotSpeaker(value: string): boolean {
  return /^(https?:|www\.|file:|note|warning|error|info|from|to|cc|bcc|subject|date|sent|reply-to)$/i.test(
    value,
  );
}

function formatChatMessage(speaker: string, text: string): string {
  const body = text.trim();
  if (!speaker) {
    return body;
  }

  return `${speaker}: ${body}`;
}

function scoreChatTranscript(text: string): number {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length === 0) {
    return 0;
  }

  const matchedLines = lines.filter((line) => matchChatLine(line) !== null).length;
  const ratio = matchedLines / lines.length;

  if (matchedLines >= 3 && ratio >= 0.5) {
    return Math.min(0.95, 0.5 + ratio * 0.45);
  }

  if (matchedLines >= 2) {
    return 0.45 + ratio * 0.3;
  }

  return ratio * 0.4;
}

export const chatTranscriptStrategy: ExtractionStrategy = {
  name: "chat_transcript",
  extract(text: string): ExtractionStrategyResult {
    const messages = assignMessageIds(parseChatLines(text));
    const confidence = scoreChatTranscript(text);

    return {
      messages,
      confidence,
      warnings: [],
      strategy: "chat_transcript",
    };
  },
};

export function detectChatTranscriptScore(text: string): number {
  return scoreChatTranscript(text);
}
