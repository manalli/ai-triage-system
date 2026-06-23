import { BaseDocumentParser } from "./base-document-parser";
import type { DocumentFile, ParseDocumentResult } from "./types";

export class JsonParser extends BaseDocumentParser {
  readonly sourceType = "json" as const;
  readonly supportedExtensions = ["json"] as const;
  readonly supportedMimeTypes = ["application/json", "text/json"] as const;

  protected async parse(file: DocumentFile): Promise<ParseDocumentResult> {
    const errors: string[] = [];
    const raw = file.content.toString("utf-8").trim();

    if (!raw) {
      return this.buildFailureResult(file, ["JSON file is empty."]);
    }

    try {
      const parsed = JSON.parse(raw) as unknown;
      const extractedText = this.extractTextFromValue(parsed);

      if (!extractedText) {
        errors.push("JSON parsed successfully but contained no extractable text values.");
      }

      return this.buildSuccessResult(
        file,
        extractedText || JSON.stringify(parsed, null, 2),
        {
          rootType: Array.isArray(parsed) ? "array" : typeof parsed,
          topLevelKeys: this.getTopLevelKeys(parsed),
          valueCount: this.countTextValues(parsed),
        },
        errors,
      );
    } catch (error) {
      return this.buildFailureResult(file, [
        "Failed to parse JSON. The file may be corrupted or contain invalid syntax.",
        this.formatError(error),
      ]);
    }
  }

  private extractTextFromValue(value: unknown): string {
    const parts: string[] = [];
    this.collectTextValues(value, parts);
    return parts.join("\n").trim();
  }

  private collectTextValues(value: unknown, parts: string[]): void {
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed) {
        parts.push(trimmed);
      }
      return;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        this.collectTextValues(item, parts);
      }
      return;
    }

    if (value && typeof value === "object") {
      for (const nested of Object.values(value)) {
        this.collectTextValues(nested, parts);
      }
    }
  }

  private countTextValues(value: unknown): number {
    let count = 0;

    if (typeof value === "string" && value.trim()) {
      return 1;
    }

    if (Array.isArray(value)) {
      for (const item of value) {
        count += this.countTextValues(item);
      }
      return count;
    }

    if (value && typeof value === "object") {
      for (const nested of Object.values(value)) {
        count += this.countTextValues(nested);
      }
    }

    return count;
  }

  private getTopLevelKeys(value: unknown): string[] {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return Object.keys(value);
    }

    return [];
  }
}
