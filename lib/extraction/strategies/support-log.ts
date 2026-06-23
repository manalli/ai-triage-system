import { assignMessageIds } from "../assign-ids";
import type { ExtractionStrategyResult } from "../types";
import type { ExtractionStrategy } from "./types";

const LOG_ENTRY_PATTERNS = [
  /^\[\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?\]\s*(.+)$/i,
  /^\[(?:INFO|WARN|WARNING|ERROR|DEBUG|TRACE|FATAL)\]\s*(.+)$/i,
  /^(?:INFO|WARN|WARNING|ERROR|DEBUG|TRACE|FATAL)\s+[-–—]\s+(.+)$/i,
  /^Ticket\s+#?\d+\s*[-–—:]\s*(.+)$/i,
  /^\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d{2}(?::\d{2})?\s+[-–—]\s*(.+)$/i,
];

function splitSupportLog(text: string): string[] {
  const chunks = text
    .split(
      /\n(?=\[\d{4}-\d{2}-\d{2}|\[(?:INFO|WARN|WARNING|ERROR|DEBUG|TRACE|FATAL)\]|(?:INFO|WARN|WARNING|ERROR|DEBUG|TRACE|FATAL)\s+[-–—]\s+|Ticket\s+#?\d+\s*[-–—:]\s*)/i,
    )
    .map((part) => part.trim())
    .filter(Boolean);

  if (chunks.length > 1) {
    return chunks.map(normalizeLogEntry).filter(Boolean);
  }

  const lineEntries = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map(normalizeLogEntry)
    .filter(Boolean);

  const matchedLines = lineEntries.filter((entry) => isLogEntry(entry)).length;
  if (matchedLines >= 2) {
    return lineEntries;
  }

  return [text.trim()];
}

function normalizeLogEntry(entry: string): string {
  for (const pattern of LOG_ENTRY_PATTERNS) {
    const match = entry.match(pattern);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  return entry.trim();
}

function isLogEntry(entry: string): boolean {
  return LOG_ENTRY_PATTERNS.some((pattern) => pattern.test(entry));
}

function scoreSupportLog(text: string): number {
  const entries = text.split("\n").map((line) => line.trim()).filter(Boolean);
  if (entries.length === 0) {
    return 0;
  }

  const matched = entries.filter((entry) => isLogEntry(entry)).length;
  const ratio = matched / entries.length;

  if (matched >= 3 && ratio >= 0.5) {
    return Math.min(0.92, 0.45 + ratio * 0.5);
  }

  if (matched >= 2) {
    return 0.35 + ratio * 0.35;
  }

  return ratio * 0.3;
}

export const supportLogStrategy: ExtractionStrategy = {
  name: "support_log",
  extract(text: string): ExtractionStrategyResult {
    const parts = splitSupportLog(text);
    const messages = assignMessageIds(parts.filter(Boolean));
    const confidence = scoreSupportLog(text);

    return {
      messages,
      confidence,
      warnings: [],
      strategy: "support_log",
    };
  },
};

export function detectSupportLogScore(text: string): number {
  return scoreSupportLog(text);
}
