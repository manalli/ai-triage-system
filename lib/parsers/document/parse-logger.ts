import type { ParseStatistics } from "./types";

export function logParseStatistics(stats: ParseStatistics): void {
  const level = stats.success ? "info" : "warn";
  const message = `[DocumentParser] ${stats.success ? "completed" : "failed"} ${stats.sourceType} parse for "${stats.fileName}" in ${stats.durationMs}ms`;

  const payload = {
    ...stats,
    message,
  };

  if (level === "info") {
    console.info(message, payload);
    return;
  }

  console.warn(message, payload);
}
