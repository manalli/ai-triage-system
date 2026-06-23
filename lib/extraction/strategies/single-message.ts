import { assignMessageIds } from "../assign-ids";
import type { ExtractionStrategyResult } from "../types";
import type { ExtractionStrategy } from "./types";

export const singleMessageStrategy: ExtractionStrategy = {
  name: "single_message",
  extract(text: string): ExtractionStrategyResult {
    return {
      messages: assignMessageIds([text.trim()]),
      confidence: 0.5,
      warnings: [],
      strategy: "single_message",
    };
  },
};
