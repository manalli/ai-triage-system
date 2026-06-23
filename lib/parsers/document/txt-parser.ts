import { BaseDocumentParser } from "./base-document-parser";
import type { DocumentFile, ParseDocumentResult } from "./types";

export class TxtParser extends BaseDocumentParser {
  readonly sourceType = "txt" as const;
  readonly supportedExtensions = ["txt", "text"] as const;
  readonly supportedMimeTypes = ["text/plain"] as const;

  protected async parse(file: DocumentFile): Promise<ParseDocumentResult> {
    const errors: string[] = [];

    if (file.content.length === 0) {
      return this.buildFailureResult(file, ["Text file is empty."]);
    }

    try {
      const extractedText = file.content.toString("utf-8").replace(/\u0000/g, "").trim();
      const lineCount = extractedText.length > 0 ? extractedText.split(/\r?\n/).length : 0;

      if (!extractedText) {
        errors.push("Text file contains no readable content.");
      }

      if (file.content.includes(0)) {
        errors.push("Null bytes were removed from the text content.");
      }

      return this.buildSuccessResult(
        file,
        extractedText,
        {
          lineCount,
          charCount: extractedText.length,
          encoding: "utf-8",
        },
        errors,
      );
    } catch (error) {
      return this.buildFailureResult(file, [
        "Failed to read text file. The file may use an unsupported encoding.",
        this.formatError(error),
      ]);
    }
  }
}
