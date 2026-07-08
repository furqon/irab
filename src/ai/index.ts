/**
 * AI Fallback module for analyzing Arabic words not found in the Wazan database.
 * To be implemented in Sprint 2.
 */

import type { RumusCategory, FunctionalType, Dhomir } from "@/engine";

/** Configuration for the AI fallback provider */
export interface AIConfig {
  provider: "openai" | "anthropic" | "ollama" | "none";
  apiKey?: string;
  model?: string;
  rateLimitRPM: number;
  batchSize: number;
}

/** Result from an AI analysis */
export interface AIAnalysisResult {
  root: string | null;
  wazan: string | null;
  rumus: RumusCategory | null;
  type: FunctionalType | null;
  dhomir: Dhomir | null;
  meaning: string | null;
  confidence: number;
  reasoning: string;
}

/** Default configuration — AI disabled by default */
const defaultConfig: AIConfig = {
  provider: "none",
  rateLimitRPM: 10,
  batchSize: 5,
};

let config: AIConfig = { ...defaultConfig };

/** Update the AI configuration */
export function configureAI(newConfig: Partial<AIConfig>): void {
  config = { ...config, ...newConfig };
}

/** Get current AI configuration */
export function getConfig(): AIConfig {
  return { ...config };
}

/** AI Analysis cache keyed by normalized token */
const cache = new Map<string, AIAnalysisResult>();

/**
 * Analyze an Arabic word using AI fallback (when not found in the database).
 * @param token - The normalized Arabic token to analyze
 * @param sentence - The full sentence context
 * @returns AI-generated analysis or null if AI is disabled
 */
export async function analyzeWithAI(
  token: string,
  _sentence: string,
): Promise<AIAnalysisResult | null> {
  if (config.provider === "none") {
    return null;
  }

  // Check cache
  const cached = cache.get(token);
  if (cached) {
    return cached;
  }

  // TODO: Implement in Sprint 2
  // 1. Build prompt with Rumus definitions
  // 2. Send to AI provider
  // 3. Parse response
  // 4. Cache result
  // 5. Return structured analysis

  return null;
}

/**
 * Analyze multiple unknown tokens in a single batch.
 * @param tokens - Array of unknown tokens
 * @param sentence - The full sentence context
 * @returns Array of AI analysis results
 */
export async function analyzeBatchWithAI(
  tokens: string[],
  sentence: string,
): Promise<AIAnalysisResult[]> {
  if (tokens.length === 0) return [];

  // TODO: Implement batch analysis in Sprint 2
  const results: AIAnalysisResult[] = [];
  for (const token of tokens) {
    const result = await analyzeWithAI(token, sentence);
    if (result) {
      results.push(result);
    }
  }
  return results;
}

/** Clear the AI analysis cache */
export function clearCache(): void {
  cache.clear();
}
