import * as cheerio from "cheerio";

import { BaseDocumentParser } from "./base-document-parser";
import type { DocumentFile, ParseDocumentResult } from "./types";

export class HtmlParser extends BaseDocumentParser {
  readonly sourceType = "html" as const;
  readonly supportedExtensions = ["html", "htm"] as const;
  readonly supportedMimeTypes = ["text/html"] as const;

  protected async parse(file: DocumentFile): Promise<ParseDocumentResult> {
    const errors: string[] = [];
    const html = file.content.toString("utf-8");

    if (!html.trim()) {
      return this.buildFailureResult(file, ["HTML file is empty."]);
    }

    try {
      const $ = cheerio.load(html);
      $("script, style, noscript, svg").remove();

      const title = $("title").first().text().trim();
      const bodyText = $("body").text();
      const extractedText = (bodyText || $.root().text()).replace(/\s+/g, " ").trim();

      if (!extractedText) {
        errors.push("No readable text content found in HTML.");
      }

      return this.buildSuccessResult(
        file,
        extractedText,
        {
          title: title || null,
          linkCount: $("a[href]").length,
          headingCount: $("h1, h2, h3, h4, h5, h6").length,
        },
        errors,
      );
    } catch (error) {
      return this.buildFailureResult(file, [
        "Failed to parse HTML. The file may be malformed or corrupted.",
        this.formatError(error),
      ]);
    }
  }
}
