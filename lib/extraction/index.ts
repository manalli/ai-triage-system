export { extractMessages } from "./extract-messages";
export { sanitizeText, normalizeWhitespace } from "./sanitize";
export { selectStrategy, extractionStrategies } from "./strategies";

export type {
  ExtractedMessage,
  ExtractionStrategyName,
  ExtractionWarning,
  MessageExtractionResult,
} from "./types";
