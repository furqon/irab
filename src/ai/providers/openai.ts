/**
 * OpenAI Provider for AI-powered Wazan analysis
 */

import OpenAI from "openai";
import { buildSystemPrompt, buildAnalysisPrompt, parseAIResponse } from "../prompt";
import type { AIAnalysisResult } from "..";

/** Internal result type from the AI call */
interface AIProviderResult {
  result: AIAnalysisResult | null;
  rawResponse: string;
  success: boolean;
}

/**
 * Analyze a single token using OpenAI.
 */
export async function analyzeWithOpenAI(
  apiKey: string,
  model: string,
  token: string,
  sentence: string,
): Promise<AIProviderResult> {
  try {
    const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });

    const systemPrompt = buildSystemPrompt();
    const userPrompt = buildAnalysisPrompt({ token, sentence });

    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const rawText = response.choices[0]?.message?.content || "";
    const parsed = parseAIResponse(rawText);

    if (!parsed) {
      return { result: null, rawResponse: rawText, success: false };
    }

    const result = mapToAIAnalysisResult(parsed, token);
    return { result, rawResponse: rawText, success: result !== null };
  } catch (error) {
    console.error("[AI/OpenAI] Error:", error);
    return { result: null, rawResponse: String(error), success: false };
  }
}

/**
 * Analyze multiple tokens in a single batch using OpenAI.
 */
export async function analyzeBatchWithOpenAI(
  apiKey: string,
  model: string,
  tokens: string[],
  sentence: string,
): Promise<AIProviderResult[]> {
  try {
    const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });
    const systemPrompt = buildSystemPrompt();

    const batchPrompt = `Analisis beberapa kata Bahasa Arab berikut dalam satu kalimat.
Berikan output dalam format JSON array.

Kalimat: ${sentence}
Kata-kata: ${tokens.join(", ")}

Output:
[
  {
    "token": "${tokens[0]}",
    "root": "...",
    "wazan_pattern": "...",
    "wazan_title": "...",
    "rumus_category": "...",
    "functional_type": "...",
    "dhomir": "...",
    "meaning_indonesian": "...",
    "confidence": 0.85,
    "reasoning": "..."
  }
]`;

    const response = await client.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: batchPrompt },
      ],
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const rawText = response.choices[0]?.message?.content || "";

    // Parse JSON array response
    const parsed = parseAIResponse(rawText);
    if (!parsed || !Array.isArray(parsed)) {
      // Fall back to individual analysis
      const results: AIProviderResult[] = [];
      for (const token of tokens) {
        results.push(await analyzeWithOpenAI(apiKey, model, token, sentence));
      }
      return results;
    }

    return tokens.map((token, i) => {
      const entry = (parsed as unknown[])[i] as Record<string, unknown> | undefined;
      if (entry) {
        // Map 'token' field from parsed entry to ensure correct mapping
        if (entry.token !== token) {
          // If token doesn't match, treat as individual
          return { result: null, rawResponse: rawText, success: false };
        }
        return {
          result: mapToAIAnalysisResult(entry, token),
          rawResponse: rawText,
          success: true,
        };
      }
      return { result: null, rawResponse: rawText, success: false };
    });
  } catch (error) {
    console.error("[AI/OpenAI] Batch error:", error);
    return tokens.map(() => ({
      result: null,
      rawResponse: String(error),
      success: false,
    }));
  }
}

/**
 * Map parsed AI response to AIAnalysisResult.
 */
function mapToAIAnalysisResult(
  parsed: Record<string, unknown>,
  token: string,
): AIAnalysisResult | null {
  const root = (parsed.root as string) || null;
  const wazan = (parsed.wazan_pattern as string) || null;
  const wazanTitle = (parsed.wazan_title as string) || null;
  const rumus = (parsed.rumus_category as string) || null;
  const typeVal = (parsed.functional_type as string) || null;
  const dhomirVal = (parsed.dhomir as string) || null;
  const meaning = (parsed.meaning_indonesian as string) || null;
  const confidence = (parsed.confidence as number) || 0.7;
  const reasoning = (parsed.reasoning as string) || "";

  // Validate types
  const validRumus = validateRumus(rumus);
  const validType = validateFunctionalType(typeVal);
  const validDhomir = validateDhomir(dhomirVal);

  return {
    token,
    root,
    wazan: wazan || wazanTitle,
    rumus: validRumus,
    type: validType,
    dhomir: validDhomir,
    meaning,
    confidence: Math.min(Math.max(confidence, 0.5), 0.95),
    reasoning,
  };
}

function validateRumus(val: string | null): AIAnalysisResult["rumus"] {
  const valid = ["3A", "3B", "3C", "4A", "4B", "4C", "4D", "5A", "5B", "5C", "5D", "5E", "6"];
  if (val && valid.includes(val)) return val as AIAnalysisResult["rumus"];
  // Try matching just the number
  if (val) {
    const match = val.match(/^(\d)/);
    if (match) {
      const num = match[1];
      if (num === "3") return "3A";
      if (num === "4") return "4A";
      if (num === "5") return "5A";
      if (num === "6") return "6";
    }
  }
  return null;
}

function validateFunctionalType(val: string | null): AIAnalysisResult["type"] {
  const valid = [
    "Fi'il Madhi", "Fi'il Mudhore'", "Fi'il Amr", "Fi'il Nahi",
    "Mashdar", "Isim Fa'il", "Isim Maf'ul", "Zamami",
  ];
  if (val && valid.includes(val)) return val as AIAnalysisResult["type"];
  // Fuzzy match
  if (val) {
    const lower = val.toLowerCase();
    if (lower.includes("madhi") || lower.includes("past") || lower.includes("lampau")) return "Fi'il Madhi";
    if (lower.includes("mudhore") || lower.includes("present") || lower.includes("sekarang")) return "Fi'il Mudhore'";
    if (lower.includes("amr") || lower.includes("command") || lower.includes("perintah")) return "Fi'il Amr";
    if (lower.includes("nahi") || lower.includes("prohibit") || lower.includes("larang")) return "Fi'il Nahi";
    if (lower.includes("masdar") || lower.includes("verbal")) return "Mashdar";
    if (lower.includes("fail") || lower.includes("active") || lower.includes("pelaku")) return "Isim Fa'il";
    if (lower.includes("maful") || lower.includes("passive") || lower.includes("objek")) return "Isim Maf'ul";
  }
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
