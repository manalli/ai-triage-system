export const SOURCE_TYPES = ["pdf", "html", "txt", "json", "csv", "unknown"] as const;

export type SourceType = (typeof SOURCE_TYPES)[number];

export type DocumentFile = {
  name: string;
  content: Buffer;
  mimeType?: string;
};

export type ParseDocumentResult = {
  sourceType: SourceType;
  extractedText: string;
  metadata: Record<string, unknown>;
  errors: string[];
};

export type ParseStatistics = {
  fileName: string;
  sourceType: SourceType;
  durationMs: number;
  success: boolean;
  textLength: number;
  errorCount: number;
  fileSizeBytes: number;
  timestamp: string;
};
