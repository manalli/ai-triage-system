export type ExtractedMessage = {
  id: string;
  text: string;
};

export type ExtractionWarning = {
  code:
    | "html_removed"
    | "whitespace_normalized"
    | "empty_message_removed"
    | "duplicate_message_removed"
    | "fallback_single_message"
    | "strategy_ambiguous"
    | "extraction_error"
    | "input_empty";
  message: string;
  detail?: string;
};

export type MessageExtractionResult = {
  messages: ExtractedMessage[];
  confidence: number;
  warnings: ExtractionWarning[];
  strategy: ExtractionStrategyName;
};

export type ExtractionStrategyName =
  | "email_thread"
  | "chat_transcript"
  | "support_log"
  | "single_message";

export type ExtractionStrategyResult = {
  messages: ExtractedMessage[];
  confidence: number;
  warnings: ExtractionWarning[];
  strategy: ExtractionStrategyName;
};

export type SanitizeResult = {
  text: string;
  warnings: ExtractionWarning[];
};
