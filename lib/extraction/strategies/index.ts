import { chatTranscriptStrategy, detectChatTranscriptScore } from "./chat-transcript";
import { emailThreadStrategy, detectEmailThreadScore } from "./email-thread";
import { singleMessageStrategy } from "./single-message";
import { supportLogStrategy, detectSupportLogScore } from "./support-log";
import type { ExtractionStrategy } from "./types";

export const extractionStrategies: ExtractionStrategy[] = [
  emailThreadStrategy,
  chatTranscriptStrategy,
  supportLogStrategy,
  singleMessageStrategy,
];

export function selectStrategy(text: string): ExtractionStrategy {
  const scores = [
    { strategy: emailThreadStrategy, score: detectEmailThreadScore(text) },
    { strategy: chatTranscriptStrategy, score: detectChatTranscriptScore(text) },
    { strategy: supportLogStrategy, score: detectSupportLogScore(text) },
  ].sort((left, right) => right.score - left.score);

  const best = scores[0];
  const emailScore = detectEmailThreadScore(text);

  if (emailScore >= 0.7) {
    return emailThreadStrategy;
  }

  if (best && best.score >= 0.45) {
    return best.strategy;
  }

  return singleMessageStrategy;
}

export {
  chatTranscriptStrategy,
  emailThreadStrategy,
  singleMessageStrategy,
  supportLogStrategy,
};
