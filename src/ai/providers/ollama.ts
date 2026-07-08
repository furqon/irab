/**
 * Ollama Provider for AI-powered Wazan analysis
 *
 * Connects to a local Ollama instance for running models like
 * llama3, qwen, or gemma locally without API keys.
 */

import { buildSystemPrompt, buildAnalysisPrompt, parseAIResponse } from "../prompt";
import type { AIAnalysisResult } from "..";

interface AIProviderResult {
  result: AIAnalysisResult | null;
  rawResponse: string;
  success: boolean;
}

interface OllamaCompletionRequest {
  model: string;
  prompt: string;
  system: string;
  stream: boolean;
  format: "json";
}

interface OllamaCompletionResponse {
  response: string;
  done: boolean;
}

const OLLAMA_BASE_URL = "http://localhost:11434";

/**
 * Analyze a single token using a local Ollama model.
 */
export async function analyzeWithOllama(
  model: string,
  baseUrl: string,
  token: string,
  sentence: string,
): Promise<AIProviderResult> {
  try {
    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildAnalysisPrompt({ token, sentence });
    const fullPrompt = `${systemPrompt}\n\n${userPrompt}`;

    const requestBody: OllamaCompletionRequest = {
      model,
      prompt: fullPrompt,
      system: systemPrompt,
      stream: false,
      format: "json",
    };

    const response = await fetch(`${baseUrl || OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status}`);
    }

    const data = (await response.json()) as OllamaCompletionResponse;
    const parsed = parseAIResponse(data.response);

    if (!parsed) {
      return { result: null, rawResponse: data.response, success: false };
    }

    const result = mapToAIAnalysisResult(parsed, token);
    return { result, rawResponse: data.response, success: result !== null };
  } catch (error) {
    console.error("[AI/Ollama] Error:", error);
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
    confidence: Math.min(Math.max(confidence, 0.3), 0.85),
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
