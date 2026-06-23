import Papa from "papaparse";

import { BaseDocumentParser } from "./base-document-parser";
import type { DocumentFile, ParseDocumentResult } from "./types";

export class CsvParser extends BaseDocumentParser {
  readonly sourceType = "csv" as const;
  readonly supportedExtensions = ["csv"] as const;
  readonly supportedMimeTypes = ["text/csv", "application/csv"] as const;

  protected async parse(file: DocumentFile): Promise<ParseDocumentResult> {
    const errors: string[] = [];
    const raw = file.content.toString("utf-8");

    if (!raw.trim()) {
      return this.buildFailureResult(file, ["CSV file is empty."]);
    }

    try {
      const result = Papa.parse<Record<string, string>>(raw, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim(),
      });

      for (const parseError of result.errors) {
        errors.push(
          `Row ${parseError.row ?? "unknown"}: ${parseError.message} (${parseError.code ?? "parse_error"})`,
        );
      }

      const rows = result.data.filter((row) =>
        Object.values(row).some((value) => String(value ?? "").trim().length > 0),
      );

      if (rows.length === 0) {
        errors.push("CSV parsed but no data rows were found.");
      }

      const headers = result.meta.fields ?? [];
      const extractedText = rows
        .map((row) => {
          if (headers.length > 0) {
            return headers
              .map((header) => `${header}: ${String(row[header] ?? "").trim()}`)
              .join(" | ");
          }

          return Object.values(row)
            .map((value) => String(value ?? "").trim())
            .join(", ");
        })
        .join("\n");

      return this.buildSuccessResult(
        file,
        extractedText.trim(),
        {
          rowCount: rows.length,
          columnCount: headers.length,
          headers,
          delimiter: result.meta.delimiter ?? ",",
          truncated: result.meta.truncated ?? false,
        },
        errors,
      );
    } catch (error) {
      return this.buildFailureResult(file, [
        "Failed to parse CSV. The file may be corrupted or use an unsupported format.",
        this.formatError(error),
      ]);
    }
  }
}
