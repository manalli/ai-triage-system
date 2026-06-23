import { detectFileType } from "./detect-file-type";
import { defaultParserFactory } from "./parser-factory";
import { logParseStatistics } from "./parse-logger";
import { normalizeDocumentInput } from "./normalize-input";
import type { DocumentFile, ParseDocumentResult } from "./types";

export async function parseDocument(
  file: DocumentFile | File | Blob,
): Promise<ParseDocumentResult> {
  const startedAt = Date.now();

  try {
    const normalizedFile = await normalizeDocumentInput(file);
    const sourceType = detectFileType(normalizedFile);
    const parser = defaultParserFactory.getParser(sourceType);

    if (!parser) {
      const result: ParseDocumentResult = {
        sourceType: "unknown",
        extractedText: "",
        metadata: {
          fileName: normalizedFile.name,
          fileSizeBytes: normalizedFile.content.length,
          detectedType: sourceType,
        },
        errors: [
          `Unsupported or undetectable file type for "${normalizedFile.name}". Supported formats: PDF, HTML, TXT, JSON, CSV.`,
        ],
      };

      logParseStatistics({
        fileName: normalizedFile.name,
        sourceType: "unknown",
        durationMs: Date.now() - startedAt,
        success: false,
        textLength: 0,
        errorCount: result.errors.length,
        fileSizeBytes: normalizedFile.content.length,
        timestamp: new Date().toISOString(),
      });

      return result;
    }

    const result = await parser.parseDocument(normalizedFile);
    const success = result.errors.length === 0 && result.extractedText.length > 0;

    logParseStatistics({
      fileName: normalizedFile.name,
      sourceType: result.sourceType,
      durationMs: Date.now() - startedAt,
      success,
      textLength: result.extractedText.length,
      errorCount: result.errors.length,
      fileSizeBytes: normalizedFile.content.length,
      timestamp: new Date().toISOString(),
    });

    return result;
  } catch (error) {
    const fallbackName = file instanceof File ? file.name : "unknown";
    const message = error instanceof Error ? error.message : "Unexpected document parsing failure.";

    const result: ParseDocumentResult = {
      sourceType: "unknown",
      extractedText: "",
      metadata: {
        fileName: fallbackName,
      },
      errors: [message],
    };

    logParseStatistics({
      fileName: fallbackName,
      sourceType: "unknown",
      durationMs: Date.now() - startedAt,
      success: false,
      textLength: 0,
      errorCount: result.errors.length,
      fileSizeBytes: 0,
      timestamp: new Date().toISOString(),
    });

    return result;
  }
}
