/**
 * AI Fallback Module for Arabic Wazan Analysis
 *
 * Provides AI-powered analysis of Arabic words not found in the pattern index.
 * Supports OpenAI, Anthropic, and Ollama providers with caching, rate limiting,
 * batch processing, and pending review storage.
 */

import type { RumusCategory, FunctionalType, Dhomir } from "@/engine";

/** AI provider types */
export type AIProvider = "openai" | "anthropic" | "ollama" | "none";

/** Configuration for the AI fallback provider */
export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
  ollamaUrl: string;
  rateLimitRPM: number;
  batchSize: number;
}

/** Result from an AI analysis */
export interface AIAnalysisResult {
  token: string;
  root: string | null;
  wazan: string | null;
  rumus: RumusCategory | null;
  type: FunctionalType | null;
  dhomir: Dhomir | null;
  meaning: string | null;
  confidence: number;
  reasoning: string;
}

/** Pending review entry for human-in-the-loop approval */
export interface PendingReviewEntry {
  token: string;
  normalized: string;
  sentence: string;
  root: string | null;
  wazan: string | null;
  rumus: RumusCategory | null;
  type: FunctionalType | null;
  dhomir: Dhomir | null;
  meaning: string | null;
  confidence: number;
  reasoning: string;
  createdAt: string;
  reviewed: boolean;
  approved: boolean | null;
}

/** Default configuration */
const DEFAULT_CONFIG: AIConfig = {
  provider: "none",
  apiKey: "",
  model: "gpt-4o-mini",
  ollamaUrl: "http://localhost:11434",
  rateLimitRPM: 10,
  batchSize: 5,
  // Anthropic fallback model
};

let config: AIConfig = { ...DEFAULT_CONFIG };

/** Analysis cache: normalized token → AIAnalysisResult */
const cache = new Map<string, AIAnalysisResult>();

/** Rate limiting: timestamps of recent requests */
const requestTimestamps: number[] = [];

/** Pending review entries */
const pendingReviews: PendingReviewEntry[] = [];

/** Update the AI configuration */
export function configureAI(newConfig: Partial<AIConfig>): void {
  config = { ...config, ...newConfig };
  // Clear cache when config changes
  if (newConfig.provider !== undefined || newConfig.apiKey !== undefined) {
    cache.clear();
  }
}

/** Get current AI configuration */
export function getConfig(): AIConfig {
  return { ...config };
}

/** Check if AI is enabled */
export function isAIEnabled(): boolean {
  return config.provider !== "none" && config.apiKey.length > 0;
}

/**
 * Check rate limit and wait if needed.
 */
async function checkRateLimit(): Promise<void> {
  const now = Date.now();
  const windowMs = 60000; // 1 minute
  const maxRequests = config.rateLimitRPM;

  // Remove timestamps outside the window
  while (requestTimestamps.length > 0 && requestTimestamps[0] < now - windowMs) {
    requestTimestamps.shift();
  }

  if (requestTimestamps.length >= maxRequests) {
    // Wait for the oldest request to expire
    const waitMs = requestTimestamps[0] - (now - windowMs) + 100;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }

  requestTimestamps.push(now);
}

/**
 * Analyze a single Arabic word using the configured AI provider.
 * @param token - The normalized Arabic token to analyze
 * @param sentence - The full sentence context for context-aware analysis
 * @returns AI-generated analysis or null if AI is disabled/fails
 */
export async function analyzeWithAI(
  token: string,
  sentence: string,
): Promise<AIAnalysisResult | null> {
  if (!isAIEnabled()) return null;

  // Check cache
  const cacheKey = `${token}|${config.provider}`;
  const cached = cache.get(cacheKey);
  if (cached) return cached;

  // Rate limit
  await checkRateLimit();

  let result: AIAnalysisResult | null = null;

  try {
    switch (config.provider) {
      case "openai": {
        const { analyzeWithOpenAI } = await import("./providers/openai");
        const providerResult = await analyzeWithOpenAI(
          config.apiKey,
          config.model || "gpt-4o-mini",
          token,
          sentence,
        );
        result = providerResult.result;
        break;
      }
      case "anthropic": {
        const { analyzeWithAnthropic } = await import("./providers/anthropic");
        const providerResult = await analyzeWithAnthropic(
          config.apiKey,
          config.model || "claude-3-haiku-20240307",
          token,
          sentence,
        );
        result = providerResult.result;
        break;
      }
      case "ollama": {
        const { analyzeWithOllama } = await import("./providers/ollama");
        const providerResult = await analyzeWithOllama(
          config.model || "llama3",
          config.ollamaUrl,
          token,
          sentence,
        );
        result = providerResult.result;
        break;
      }
      default:
        return null;
    }
  } catch (error) {
    console.error("[AI] Analysis error:", error);
    return null;
  }

  // Cache the result
  if (result) {
    cache.set(cacheKey, result);

    // Save high-confidence results for pending review
    if (result.confidence >= 0.7) {
      addPendingReview({
        token,
        normalized: token,
        sentence,
        root: result.root,
        wazan: result.wazan,
        rumus: result.rumus,
        type: result.type,
        dhomir: result.dhomir,
        meaning: result.meaning,
        confidence: result.confidence,
        reasoning: result.reasoning,
        createdAt: new Date().toISOString(),
        reviewed: false,
        approved: null,
      });
    }
  }

  return result;
}

/**
 * Analyze multiple unknown tokens in a batch.
 */
export async function analyzeBatchWithAI(
  tokens: string[],
  sentence: string,
): Promise<AIAnalysisResult[]> {
  if (tokens.length === 0) return [];
  if (!isAIEnabled()) return [];

  // Check cache first
  const uncached = tokens.filter((t) => !cache.has(`${t}|${config.provider}`));
  if (uncached.length === 0) {
    return tokens
      .map((t) => cache.get(`${t}|${config.provider}`))
      .filter((r): r is AIAnalysisResult => r !== null);
  }

  // Only batch if using OpenAI and there are multiple uncached tokens
  if (config.provider === "openai" && uncached.length > 1) {
    await checkRateLimit();
    try {
      const { analyzeBatchWithOpenAI } = await import("./providers/openai");
      const batchResults = await analyzeBatchWithOpenAI(
        config.apiKey,
        config.model || "gpt-4o-mini",
        tokens,
        sentence,
      );

      return batchResults
        .map((r, i) => {
          if (r.result) {
            cache.set(`${tokens[i]}|${config.provider}`, r.result);
          }
          return r.result;
        })
        .filter((r): r is AIAnalysisResult => r !== null);
    } catch {
      // Fall through to individual analysis
    }
  }

  // Individual analysis (works for all providers)
  const results: AIAnalysisResult[] = [];
  for (const token of tokens) {
    const result = await analyzeWithAI(token, sentence);
    if (result) {
      results.push(result);
    }
  }
  return results;
}

/** Add a pending review entry */
function addPendingReview(entry: PendingReviewEntry): void {
  pendingReviews.push(entry);
  // Keep only the latest 100 entries
  while (pendingReviews.length > 100) {
    pendingReviews.shift();
  }
}

/** Get all pending reviews */
export function getPendingReviews(): PendingReviewEntry[] {
  return [...pendingReviews];
}

/** Mark a pending review as approved/rejected */
export function updateReviewStatus(
  index: number,
  approved: boolean,
  edits?: Partial<PendingReviewEntry>,
): void {
  if (index >= 0 && index < pendingReviews.length) {
    pendingReviews[index].reviewed = true;
    pendingReviews[index].approved = approved;
    if (edits) {
      Object.assign(pendingReviews[index], edits);
    }
  }
}

/** Get pending reviews that haven't been reviewed yet */
export function getUnreviewed(): PendingReviewEntry[] {
  return pendingReviews.filter((r) => !r.reviewed);
}

/** Clear the AI analysis cache */
export function clearCache(): void {
  cache.clear();
}

/** Get cache statistics */
export function getCacheStats(): { size: number; hits: number; misses: number } {
  return {
    size: cache.size,
    hits: 0, // Simplified — would need a counter for full tracking
    misses: 0,
  };
}

/** Export pending reviews as JSON for download */
export function exportPendingReviews(): string {
  return JSON.stringify(pendingReviews, null, 2);
}
