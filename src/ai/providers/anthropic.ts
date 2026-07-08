/**
 * Anthropic Provider for AI-powered Wazan analysis
 *
 * Stub implementation — requires @anthropic-ai/sdk package.
 * Works identically to the OpenAI provider via the Claude API.
 */

import { buildSystemPrompt, buildAnalysisPrompt, parseAIResponse } from "../prompt";
import type { AIAnalysisResult } from "..";

interface AIProviderResult {
  result: AIAnalysisResult | null;
  rawResponse: string;
  success: boolean;
}

/**
 * Analyze a single token using Anthropic Claude.
 */
export async function analyzeWithAnthropic(
  apiKey: string,
  model: string,
  token: string,
  sentence: string,
): Promise<AIProviderResult> {
  try {
    // Dynamically import to avoid hard dependency
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });

    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildAnalysisPrompt({ token, sentence });

    const response = await client.messages.create({
      model,
      max_tokens: 500,
      system: systemPrompt,
      messages: [
        { role: "user", content: userPrompt },
      ],
    });

    const rawText = response.content
      .filter((block: { type: string }) => block.type === "text")
      .map((block: { type: string; text?: string }) => (block.text ?? ""))
      .join("");

    const parsed = parseAIResponse(rawText);
    if (!parsed) {
      return { result: null, rawResponse: rawText, success: false };
    }

    const result = mapToAIAnalysisResult(parsed, token);
    return { result, rawResponse: rawText, success: result !== null };
  } catch (error) {
    console.error("[AI/Anthropic] Error:", error);
    return { result: null, rawResponse: String(error), success: false };
  }
}

function mapToAIAnalysisResult(
  parsed: Record<string, unknown>,
  token: string,
): AIAnalysisResult | null {
  const root = (parsed.root as string) || null;
  const wazan = (parsed.wazan_pattern as string) || (parsed.wazan_title as string) || null;
  const rumus = (parsed.rumus_category as string) || null;
  const typeVal = (parsed.functional_type as string) || null;
  const dhomirVal = (parsed.dhomir as string) || null;
  const meaning = (parsed.meaning_indonesian as string) || null;
  const confidence = (parsed.confidence as number) || 0.7;
  const reasoning = (parsed.reasoning as string) || "";

  return {
    token,
    root,
    wazan,
    rumus: validateRumus(rumus),
    type: validateFunctionalType(typeVal),
    dhomir: validateDhomir(dhomirVal),
    meaning,
    confidence: Math.min(Math.max(confidence, 0.5), 0.95),
    reasoning,
  };
}

function validateRumus(val: string | null): AIAnalysisResult["rumus"] {
  const valid = ["3A", "3B", "3C", "4A", "4B", "4C", "4D", "5A", "5B", "5C", "5D", "5E", "6"];
  if (val && valid.includes(val)) return val as AIAnalysisResult["rumus"];
  return null;
}

function validateFunctionalType(val: string | null): AIAnalysisResult["type"] {
  const valid = [
    "Fi'il Madhi", "Fi'il Mudhore'", "Fi'il Amr", "Fi'il Nahi",
    "Mashdar", "Isim Fa'il", "Isim Maf'ul", "Zamami",
  ];
  if (val && valid.includes(val)) return val as AIAnalysisResult["type"];
  return null;
}

function validateDhomir(val: string | null): AIAnalysisResult["dhomir"] {
  const valid = [
    "Huwa", "Huma", "Hum", "Hiya", "Hunna",
    "Anta", "Antuma", "Antum", "Anti", "Antunna",
    "Ana", "Nahnu",
  ];
  if (val && valid.includes(val)) return val as AIAnalysisResult["dhomir"];
  return null;
}
