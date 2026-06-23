import type { DocumentFile, ParseDocumentResult, SourceType } from "./types";

export interface DocumentParser {
  readonly sourceType: SourceType;
  readonly supportedExtensions: readonly string[];
  readonly supportedMimeTypes: readonly string[];
  parseDocument(file: DocumentFile): Promise<ParseDocumentResult>;
}
