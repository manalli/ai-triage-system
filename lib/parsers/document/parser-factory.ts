import type { DocumentParser } from "./document-parser.interface";
import { CsvParser } from "./csv-parser";
import { HtmlParser } from "./html-parser";
import { JsonParser } from "./json-parser";
import { PdfParser } from "./pdf-parser";
import { TxtParser } from "./txt-parser";
import type { DocumentFile, SourceType } from "./types";
import { detectFileType } from "./detect-file-type";

export class ParserFactory {
  private readonly parsers: DocumentParser[];

  constructor(parsers: DocumentParser[] = ParserFactory.createDefaultParsers()) {
    this.parsers = parsers;
  }

  static createDefaultParsers(): DocumentParser[] {
    return [
      new PdfParser(),
      new HtmlParser(),
      new JsonParser(),
      new CsvParser(),
      new TxtParser(),
    ];
  }

  getParser(sourceType: SourceType): DocumentParser | null {
    if (sourceType === "unknown") {
      return null;
    }

    return this.parsers.find((parser) => parser.sourceType === sourceType) ?? null;
  }

  getParserForFile(file: DocumentFile): DocumentParser | null {
    const sourceType = detectFileType(file);
    return this.getParser(sourceType);
  }

  getAllParsers(): readonly DocumentParser[] {
    return this.parsers;
  }
}

export const defaultParserFactory = new ParserFactory();
