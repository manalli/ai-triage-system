import { PDFParse } from "pdf-parse";

import { BaseDocumentParser } from "./base-document-parser";
import type { DocumentFile, ParseDocumentResult } from "./types";

export class PdfParser extends BaseDocumentParser {
  readonly sourceType = "pdf" as const;
  readonly supportedExtensions = ["pdf"] as const;
  readonly supportedMimeTypes = ["application/pdf"] as const;

  protected async parse(file: DocumentFile): Promise<ParseDocumentResult> {
    const errors: string[] = [];

    if (file.content.length === 0) {
      return this.buildFailureResult(file, ["PDF file is empty."]);
    }

    if (file.content.subarray(0, 5).toString("ascii") !== "%PDF-") {
      errors.push("File does not contain a valid PDF header.");
    }

    let parser: PDFParse | undefined;

    try {
      parser = new PDFParse({ data: file.content });
      const [textResult, infoResult] = await Promise.all([
        parser.getText(),
        parser.getInfo().catch(() => null),
      ]);

      const extractedText = textResult.text.trim();

      if (!extractedText) {
        errors.push("No extractable text found in PDF.");
      }

      return this.buildSuccessResult(
        file,
        extractedText,
        {
          pageCount: textResult.total,
          pagesWithText: textResult.pages.filter((page) => page.text.trim().length > 0).length,
          title: infoResult?.info?.Title ?? null,
          author: infoResult?.info?.Author ?? null,
          creator: infoResult?.info?.Creator ?? null,
        },
        errors,
      );
    } catch (error) {
      return this.buildFailureResult(file, [
        "Failed to parse PDF. The file may be corrupted or password-protected.",
        this.formatError(error),
      ]);
    } finally {
      await parser?.destroy().catch(() => undefined);
    }
  }
}
