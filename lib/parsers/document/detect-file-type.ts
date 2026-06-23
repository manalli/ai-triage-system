import type { DocumentFile, SourceType } from "./types";

const EXTENSION_MAP: Record<string, SourceType> = {
  pdf: "pdf",
  html: "html",
  htm: "html",
  txt: "txt",
  text: "txt",
  json: "json",
  csv: "csv",
};

const MIME_MAP: Record<string, SourceType> = {
  "application/pdf": "pdf",
  "text/html": "html",
  "text/plain": "txt",
  "application/json": "json",
  "text/json": "json",
  "text/csv": "csv",
  "application/csv": "csv",
};

export function detectFileType(file: DocumentFile): SourceType {
  const fromExtension = detectFromExtension(file.name);
  if (fromExtension !== "unknown") {
    return fromExtension;
  }

  if (file.mimeType) {
    const fromMime = MIME_MAP[file.mimeType.toLowerCase()];
    if (fromMime) {
      return fromMime;
    }
  }

  return detectFromContent(file.content);
}

function detectFromExtension(fileName: string): SourceType {
  const extension = fileName.split(".").pop()?.toLowerCase();
  if (!extension) {
    return "unknown";
  }

  return EXTENSION_MAP[extension] ?? "unknown";
}

function detectFromContent(content: Buffer): SourceType {
  if (content.length === 0) {
    return "unknown";
  }

  if (isPdfBuffer(content)) {
    return "pdf";
  }

  const textSample = content.subarray(0, Math.min(content.length, 8192)).toString("utf-8").trim();

  if (looksLikeHtml(textSample)) {
    return "html";
  }

  if (looksLikeJson(textSample)) {
    return "json";
  }

  if (looksLikeCsv(textSample)) {
    return "csv";
  }

  if (isMostlyText(content)) {
    return "txt";
  }

  return "unknown";
}

function isPdfBuffer(content: Buffer): boolean {
  return content.subarray(0, 5).toString("ascii") === "%PDF-";
}

function looksLikeHtml(text: string): boolean {
  return /<!doctype\s+html/i.test(text) || /<\s*(html|head|body|div|p|span|table)\b/i.test(text);
}

function looksLikeJson(text: string): boolean {
  if (!(text.startsWith("{") || text.startsWith("["))) {
    return false;
  }

  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
}

function looksLikeCsv(text: string): boolean {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    return false;
  }

  const delimiterCounts = lines.slice(0, 10).map((line) => line.split(",").length);
  const firstCount = delimiterCounts[0];

  if (firstCount < 2) {
    return false;
  }

  const consistentRows = delimiterCounts.filter((count) => count === firstCount).length;
  return consistentRows >= Math.min(2, lines.length);
}

function isMostlyText(content: Buffer): boolean {
  const sample = content.subarray(0, Math.min(content.length, 4096));
  let nonTextBytes = 0;

  for (const byte of sample) {
    const isPrintable =
      byte === 9 ||
      byte === 10 ||
      byte === 13 ||
      (byte >= 32 && byte <= 126) ||
      byte >= 128;

    if (!isPrintable) {
      nonTextBytes += 1;
    }
  }

  return nonTextBytes / sample.length < 0.05;
}
