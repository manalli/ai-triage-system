import type { ExtractedMessage } from "./types";

export function assignMessageIds(texts: string[]): ExtractedMessage[] {
  return texts.map((text, index) => ({
    id: `msg-${index + 1}`,
    text,
  }));
}
