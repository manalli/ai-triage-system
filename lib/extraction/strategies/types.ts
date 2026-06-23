import type { ExtractionStrategyName, ExtractionStrategyResult } from "../types";

export type ExtractionStrategy = {
  name: ExtractionStrategyName;
  extract: (text: string) => ExtractionStrategyResult;
};
