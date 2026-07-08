/**
 * Core morphological analysis engine for Arabic-to-Indonesian Wazan analysis.
 *
 * Wires together the normalizer, tokenizer, pattern index, wazan detector,
 * root extractor, AI fallback, and meaning dictionary into a single pipeline.
 */

import { tokenize } from "./tokenizer";
import { analyzeToken, createAIBasedAnalysis, detectWazan } from "./wazan-detector";
import { buildPatternIndex, getIndexSize } from "./pattern-index";
import { analyzeBatchWithAI, isAIEnabled as isAiAvailable } from "@/ai";
import meaningsData from "../data/meanings.json";

/** Rumus category for Wazan patterns */
export type RumusCategory = "3A" | "3B" | "3C" | "4A" | "4B" | "4C" | "4D" | "5A" | "5B" | "5C" | "5D" | "5E" | "6";

/** Functional type (Tashrif Ishthilahi) */
export type FunctionalType =
  | "Fi'il Madhi"
  | "Fi'il Mudhore'"
  | "Fi'il Amr"
  | "Fi'il Nahi"
  | "Mashdar"
  | "Isim Fa'il"
  | "Isim Maf'ul"
  | "Zamami";

/** Subject pronoun (Dhomir / Tashrif Lughowi) */
export type Dhomir =
  | "Huwa" | "Huma" | "Hum"
  | "Hiya" | "Hunna"
  | "Anta" | "Antuma" | "Antum" | "Anti" | "Antunna"
  | "Ana" | "Nahnu";

/** Source of the analysis result */
export type AnalysisSource = "database" | "ai_fallback" | "heuristic";

/** Analysis result for a single token */
export interface TokenAnalysis {
  token: string;
  normalized: string;
  root: string | null;
  wazan: string | null;
  rumus: RumusCategory | null;
  type: FunctionalType | null;
  dhomir: Dhomir | null;
  meaning: string | null;
  confidence: number;
  source: AnalysisSource;
  prefix?: string;
  isParticle?: boolean;
  /** Chapter ID for full Tashrif lookup (DB-sourced tokens only) */
  chapterId?: string;
}

/** Result of analyzing an entire sentence */
export interface SentenceAnalysis {
  sentence: string;
  tokens: TokenAnalysis[];
  durationMs: number;
  stats: {
    totalPatterns: number;
    knownTokens: number;
    aiTokens: number;
    heuristicTokens: number;
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const meanings: Record<string, { meaning_base: string; wazan_modifiers?: Record<string, string>; notes?: string }> = (meaningsData as any);

/**
 * Look up Indonesian meaning for a root.
 */
export function lookupMeaning(root: string | null, rumus?: RumusCategory | null): string | null {
  if (!root) return null;
  const entry = meanings[root];
  if (!entry) return null;

  let meaning = entry.meaning_base;
  if (rumus && entry.wazan_modifiers) {
    const modifier = entry.wazan_modifiers[rumus];
    if (modifier) {
      meaning = modifier;
    }
  }
  return meaning;
}

/**
 * Analyze a full Arabic sentence — synchronous DB-only mode.
 * For AI-powered analysis, use analyzeSentenceWithAI.
 */
export function analyzeSentence(text: string): SentenceAnalysis {
  const start = performance.now();
  const index = buildPatternIndex();
  const tokens = tokenize(text);

  const analyses: TokenAnalysis[] = tokens.map((t) => {
    const analysis = analyzeToken(t.original, t.normalized, t.stripped, t.isParticle);
    const meaning = lookupMeaning(analysis.root, analysis.rumus);
    if (meaning) {
      analysis.meaning = meaning;
    }
    analysis.prefix = t.prefix || undefined;
    analysis.isParticle = t.isParticle || undefined;
    return analysis;
  });

  return {
    sentence: text,
    tokens: analyses,
    durationMs: Math.round(performance.now() - start),
    stats: {
      totalPatterns: getIndexSize(index),
      knownTokens: analyses.filter((a) => a.source === "database").length,
      aiTokens: analyses.filter((a) => a.source === "ai_fallback").length,
      heuristicTokens: analyses.filter((a) => a.source === "heuristic").length,
    },
  };
}

/**
 * Analyze a full Arabic sentence with AI fallback for unknown tokens.
 * Unknown tokens are collected and sent to the AI provider in batches.
 */
export async function analyzeSentenceWithAI(text: string): Promise<SentenceAnalysis> {
  const start = performance.now();
  const index = buildPatternIndex();
  const tokens = tokenize(text);

  // First pass: DB lookup + identify unknown tokens
  const unknownTokens: Array<{ token: string; normalized: string; stripped: string }> = [];
  const analyses: TokenAnalysis[] = [];

  for (const t of tokens) {
    if (t.isParticle) {
      analyses.push({
        token: t.original,
        normalized: t.normalized,
        root: null,
        wazan: null,
        rumus: null,
        type: null,
        dhomir: null,
        meaning: "Kata fungsi (partikel)",
        confidence: 1.0,
        source: "heuristic",
        prefix: t.prefix || undefined,
        isParticle: true,
      });
      continue;
    }

    const detection = detectWazan(t.original, t.stripped);
    if (detection.found && detection.entries.length > 0) {
      // DB hit — use synchronous analysis
      const analysis = analyzeToken(t.original, t.normalized, t.stripped, false);
      const meaning = lookupMeaning(analysis.root, analysis.rumus);
      if (meaning) analysis.meaning = meaning;
      analysis.prefix = t.prefix || undefined;
      analyses.push(analysis);
    } else {
      // Unknown — will try AI
      unknownTokens.push({
        token: t.original,
        normalized: t.normalized,
        stripped: t.stripped,
      });
    }
  }

  // Second pass: AI analysis for unknown tokens
  if (unknownTokens.length > 0 && isAiAvailable()) {
    const unknownNormals = unknownTokens.map((u) => u.normalized);
    const aiResults = await analyzeBatchWithAI(unknownNormals, text);

    for (let i = 0; i < unknownTokens.length; i++) {
      const u = unknownTokens[i];
      const aiResult = aiResults[i] || null;
      const analysis = createAIBasedAnalysis(u.token, u.normalized, u.stripped, aiResult);
      const meaning = lookupMeaning(analysis.root, analysis.rumus);
      if (meaning) analysis.meaning = meaning;
      analysis.prefix = undefined;
      analyses.push(analysis);
    }
  } else if (unknownTokens.length > 0) {
    // No AI available — use heuristic fallback
    for (const u of unknownTokens) {
      const analysis = analyzeToken(u.token, u.normalized, u.stripped, false);
      const meaning = lookupMeaning(analysis.root, analysis.rumus);
      if (meaning) analysis.meaning = meaning;
      analysis.prefix = undefined;
      analyses.push(analysis);
    }
  }

  return {
    sentence: text,
    tokens: analyses,
    durationMs: Math.round(performance.now() - start),
    stats: {
      totalPatterns: getIndexSize(index),
      knownTokens: analyses.filter((a) => a.source === "database").length,
      aiTokens: analyses.filter((a) => a.source === "ai_fallback").length,
      heuristicTokens: analyses.filter((a) => a.source === "heuristic").length,
    },
  };
}

/**
 * Initialize the engine (pre-builds the pattern index).
 */
export function initializeEngine(): void {
  const start = performance.now();
  const index = buildPatternIndex();
  console.log(`[Engine] Pattern index built: ${getIndexSize(index)} forms in ${Math.round(performance.now() - start)}ms`);
}

/** Re-export useful functions */
export { tokenize } from "./tokenizer";
export { normalize, removeDiacritics } from "./normalizer";
export { extractRoot, isValidRoot } from "./root-extractor";
export { getAllRumus, getRumusIndonesian, getRumusColor } from "./rumus-mapper";
export type { PatternIndexEntry, PatternIndex } from "./pattern-index";
export { getTashrifByChapterId } from "./tashrif-lookup";
export type { TashrifData, TenseTable, ConjugationRow, DerivedForm } from "./tashrif-lookup";
export { configureAI, getConfig, isAIEnabled, getPendingReviews, getUnreviewed, clearCache, getCacheStats } from "@/ai";
export type { AIProvider } from "@/ai";
