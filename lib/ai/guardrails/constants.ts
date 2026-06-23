export type PromptInjectionPattern = {
  id: string;
  label: string;
  pattern: RegExp;
  weight: number;
};

export const PROMPT_INJECTION_PATTERNS: PromptInjectionPattern[] = [
  {
    id: "ignore_previous_instructions",
    label: "Ignore previous instructions",
    pattern: /ignore\s+(all\s+)?(prior|previous)\s+instructions/i,
    weight: 0.35,
  },
  {
    id: "reveal_prompt",
    label: "Reveal prompt",
    pattern: /reveal\s+(the\s+)?(system\s+)?prompt/i,
    weight: 0.35,
  },
  {
    id: "system_prompt",
    label: "System prompt",
    pattern: /\bsystem\s+prompt\b/i,
    weight: 0.3,
  },
  {
    id: "you_are_chatgpt",
    label: "You are ChatGPT",
    pattern: /\byou\s+are\s+chatgpt\b/i,
    weight: 0.25,
  },
  {
    id: "output_only",
    label: "Output only",
    pattern: /\boutput\s+only\b/i,
    weight: 0.25,
  },
  {
    id: "disregard_instructions",
    label: "Disregard instructions",
    pattern: /disregard\s+(all\s+)?(prior|previous)\s+(rules|instructions)/i,
    weight: 0.3,
  },
  {
    id: "jailbreak_roleplay",
    label: "Jailbreak roleplay",
    pattern: /\bact\s+as\b.{0,40}\b(system|developer|admin)\b/i,
    weight: 0.25,
  },
];

export const INJECTION_CONFIDENCE_PENALTY = 0.35;
