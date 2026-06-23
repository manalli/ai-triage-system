import "server-only";

import Groq from "groq-sdk";

import { DEFAULT_GROQ_MODEL, DEFAULT_TRIAGE_TIMEOUT_MS } from "./constants";
import { normalizeGroqError } from "./groq-errors";
import { classifyWithMockTriage } from "./mock-triage";
import { TRIAGE_SYSTEM_PROMPT } from "./prompts";
import type { TriageMessage } from "./schemas";
import { withTimeout } from "./timeout";

export type GroqGenerateResult = {
  text: string;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  mock?: boolean;
};

export type GroqGenerateOptions = {
  timeoutMs?: number;
  modelName?: string;
  messages?: TriageMessage[];
};

export function isMockTriageEnabled(): boolean {
  return (
    process.env.MOCK_TRIAGE === "true" ||
    process.env.GROQ_MOCK_TRIAGE === "true" ||
    process.env.GEMINI_MOCK_TRIAGE === "true"
  );
}

function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured.");
  }

  return new Groq({ apiKey });
}

export async function generateTriageJson(
  prompt: string,
  options: GroqGenerateOptions = {},
): Promise<GroqGenerateResult> {
  if (isMockTriageEnabled() && options.messages) {
    const results = classifyWithMockTriage(options.messages);
    const text = JSON.stringify({ results });

    return {
      text,
      usageMetadata: {
        promptTokenCount: Math.ceil(prompt.length / 4),
        candidatesTokenCount: Math.ceil(text.length / 4),
        totalTokenCount: Math.ceil((prompt.length + text.length) / 4),
      },
      mock: true,
    };
  }

  const client = getGroqClient();
  const modelName = options.modelName ?? process.env.GROQ_MODEL ?? DEFAULT_GROQ_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TRIAGE_TIMEOUT_MS;
  const startedAt = Date.now();

  try {
    const completion = await withTimeout(
      client.chat.completions.create({
        model: modelName,
        messages: [
          { role: "system", content: TRIAGE_SYSTEM_PROMPT },
          { role: "user", content: prompt },
        ],
        temperature: 0.1,
        response_format: { type: "json_object" },
      }),
      timeoutMs,
      "Groq triage request",
    );

    const latencyMs = Date.now() - startedAt;
    const text = completion.choices[0]?.message?.content?.trim() ?? "";

    if (!text) {
      throw new Error(`Groq returned an empty response after ${latencyMs}ms.`);
    }

    return {
      text,
      usageMetadata: {
        promptTokenCount: completion.usage?.prompt_tokens,
        candidatesTokenCount: completion.usage?.completion_tokens,
        totalTokenCount: completion.usage?.total_tokens,
      },
    };
  } catch (error) {
    throw normalizeGroqError(error);
  }
}
