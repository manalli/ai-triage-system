import type { ExtractionWarning, SanitizeResult } from "./types";

const HTML_TAG_PATTERN = /<[^>]+>/g;

const HTML_ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

export function sanitizeText(text: string): SanitizeResult {
  const warnings: ExtractionWarning[] = [];
  let working = text ?? "";

  if (HTML_TAG_PATTERN.test(working)) {
    const withoutHtml = working.replace(HTML_TAG_PATTERN, " ");
    warnings.push({
      code: "html_removed",
      message: "Removed HTML tags from extracted text.",
      detail: `Reduced content from ${working.length} to ${withoutHtml.length} characters after tag removal.`,
    });
    working = withoutHtml;
  }

  for (const [entity, value] of Object.entries(HTML_ENTITIES)) {
    if (working.includes(entity)) {
      working = working.replaceAll(entity, value);
    }
  }

  const beforeWhitespace = working;
  working = normalizeWhitespace(working);

  if (working !== beforeWhitespace.trim()) {
    warnings.push({
      code: "whitespace_normalized",
      message: "Normalized duplicate whitespace and blank lines.",
    });
  }

  return { text: working, warnings };
}

export function normalizeWhitespace(text: string): string {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

export function isEmptyMessage(text: string): boolean {
  return text.trim().length === 0;
}
