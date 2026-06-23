import type { DocumentParser } from "./document-parser.interface";
import type { DocumentFile, ParseDocumentResult, SourceType } from "./types";

export abstract class BaseDocumentParser implements DocumentParser {
  abstract readonly sourceType: SourceType;
  abstract readonly supportedExtensions: readonly string[];
  abstract readonly supportedMimeTypes: readonly string[];

  async parseDocument(file: DocumentFile): Promise<ParseDocumentResult> {
    try {
      return await this.parse(file);
    } catch (error) {
      return this.buildFailureResult(file, [this.formatError(error)]);
    }
  }

  protected abstract parse(file: DocumentFile): Promise<ParseDocumentResult>;

  protected buildSuccessResult(
    file: DocumentFile,
    extractedText: string,
    metadata: Record<string, unknown> = {},
    errors: string[] = [],
  ): ParseDocumentResult {
    return {
      sourceType: this.sourceType,
      extractedText,
      metadata: {
        fileName: file.name,
        fileSizeBytes: file.content.length,
        ...metadata,
      },
      errors,
    };
  }

  protected buildFailureResult(
    file: DocumentFile,
    errors: string[],
    metadata: Record<string, unknown> = {},
  ): ParseDocumentResult {
    return {
      sourceType: this.sourceType,
      extractedText: "",
      metadata: {
        fileName: file.name,
        fileSizeBytes: file.content.length,
        ...metadata,
      },
      errors,
    };
  }

  protected formatError(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }

    return "An unexpected parsing error occurred.";
  }
}
