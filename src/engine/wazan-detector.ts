/**
 * Wazan Detector
 *
 * Core detection engine that looks up tokens in the Pattern Index
 * and returns structured analysis results. Falls back to heuristic
 * or AI analysis when DB lookup fails.
 */

import type { TokenAnalysis, RumusCategory, FunctionalType, Dhomir } from "./index";
import { lookupInIndex, buildPatternIndex } from "./pattern-index";
import type { PatternIndexEntry } from "./pattern-index";
import { extractRoot, isValidRoot, guessRoot } from "./root-extractor";
import { normalize } from "./normalizer";
import type { AIAnalysisResult } from "@/ai";

/** Result of a Wazan detection attempt */
export interface DetectionResult {
  found: boolean;
  entries: PatternIndexEntry[];
  normalized: string;
  stripped: string;
}

const SUFFIX_DHOMIR_MAP: Array<{ suffix: string; dhomir: Dhomir }> = [
  { suffix: "وا", dhomir: "Hum" },
  { suffix: "تما", dhomir: "Antuma" },
  { suffix: "تن", dhomir: "Antunna" },
  { suffix: "تم", dhomir: "Antum" },
  { suffix: "تا", dhomir: "Huma" },
  { suffix: "ت", dhomir: "Anta" },
  { suffix: "نا", dhomir: "Nahnu" },
  { suffix: "ون", dhomir: "Hum" },
  { suffix: "ين", dhomir: "Anti" },
  { suffix: "ان", dhomir: "Huma" },
  { suffix: "ن", dhomir: "Hunna" },
  { suffix: "ي", dhomir: "Ana" },
  { suffix: "ا", dhomir: "Huma" },
];

export function detectWazan(token: string, stripped: string): DetectionResult {
  const normalized = normalize(token);
  const strippedNorm = normalize(stripped);

  const index = buildPatternIndex();
  const entries = lookupInIndex(index, normalized);

  if (entries.length > 0) {
    return { found: true, entries, normalized, stripped: strippedNorm };
  }

  if (normalized !== strippedNorm) {
    const strippedEntries = lookupInIndex(index, strippedNorm);
    if (strippedEntries.length > 0) {
      return { found: true, entries: strippedEntries, normalized, stripped: strippedNorm };
    }
  }

  return { found: false, entries: [], normalized, stripped: strippedNorm };
}

/**
 * Analyze a single token synchronously (DB lookup + heuristic fallback).
 * For AI-powered analysis, use analyzeTokenWithAI.
 */
export function analyzeToken(
  original: string,
  normalized: string,
  stripped: string,
  isParticle: boolean,
): TokenAnalysis {
  if (isParticle) {
    return {
      token: original,
      normalized,
      root: null,
      wazan: null,
      rumus: null,
      type: null,
      dhomir: null,
      meaning: "Kata fungsi (partikel)",
      confidence: 1.0,
      source: "heuristic",
    };
  }

  const detection = detectWazan(original, stripped);

  if (detection.found && detection.entries.length > 0) {
    const best = detection.entries[0];
    const root = extractRoot(normalized, best.wazanTitle, best.rumus) || best.exampleRoot;

    return {
      token: original,
      normalized,
      root: isValidRoot(root) ? root : best.exampleRoot,
      wazan: best.wazanTitle,
      rumus: best.rumus,
      type: best.tense,
      dhomir: best.dhomir,
      meaning: best.exampleMeaning || null,
      confidence: 1.0,
      source: "database",
      chapterId: best.chapterId,
    };
  }

  const guessedRoot = guessRoot(normalized);

  return {
    token: original,
    normalized,
    root: isValidRoot(guessedRoot) ? guessedRoot : null,
    wazan: guessWazanFromToken(normalized),
    rumus: detectRumusFromToken(normalized),
    type: guessTypeFromToken(normalized),
    dhomir: guessDhomirFromToken(normalized),
    meaning: null,
    confidence: 0.3,
    source: "heuristic",
  };
}

/**
 * Analyze a token with optional AI fallback.
 * Used when the token is not found in the DB and AI is enabled.
 */
export function createAIBasedAnalysis(
  original: string,
  normalized: string,
  stripped: string,
  aiResult: AIAnalysisResult | null,
): TokenAnalysis {
  if (!aiResult) {
    // AI returned nothing — use heuristic
    return analyzeToken(original, normalized, stripped, false);
  }

  return {
    token: original,
    normalized,
    root: aiResult.root,
    wazan: aiResult.wazan,
    rumus: aiResult.rumus,
    type: aiResult.type,
    dhomir: aiResult.dhomir,
    meaning: aiResult.meaning || null,
    confidence: aiResult.confidence,
    source: "ai_fallback",
  };
}

function detectRumusFromToken(token: string): RumusCategory | null {
  // Rumus 6 (Istaf'ala): Mudhori' starts with يست/تست/نست/أست, Amr starts with است
  if (token.length >= 6) {
    if (token.startsWith("يست") || token.startsWith("تست") || token.startsWith("أست") || token.startsWith("نست")) return "6";
    if (token.startsWith("است")) return "6";
  }
  if (token.startsWith("افتع") && token.length >= 5) return "5C";
  if (token.startsWith("انفع") && token.length >= 5) return "5D";
  if (token.startsWith("تفعل") && token.length >= 5) return "5A";
  if (token.startsWith("تفاع") && token.length >= 5) return "5B";
  if (token.startsWith("افع") && token.endsWith("ل") && token.length >= 5) return "5E";
  if (token.startsWith("أف") && token.length >= 4) return "4C";
  if (token.startsWith("أفعل") || token.startsWith("افعل")) return "4C";
  if (token.length >= 3 && token[1] === "ا" && token.length >= 4) return "4B";
  if (token.length >= 3) {
    if (token.length >= 4) return "4A";
    return "3A";
  }
  return "3A";
}

function guessWazanFromToken(token: string): string | null {
  const rumus = detectRumusFromToken(token);
  if (!rumus) return null;
  switch (rumus) {
    case "3A": return "فَعَلَ يَفْعُلُ";
    case "3B": return "فَعَلَ يَفْعِلُ";
    case "3C": return "فَعَلَ يَفْعَلُ";
    case "4A": return "فَعَّلَ يُفَعِّلُ";
    case "4B": return "فَاعَلَ يُفَاعِلُ";
    case "4C": return "أَفْعَلَ يُفْعِلُ";
    case "5A": return "تَفَعَّلَ يَتَفَعَّلُ";
    case "5B": return "تَفَاعَلَ يَتَفَاعَلُ";
    case "5C": return "افْتَعَلَ يَفْتَعِلُ";
    case "5D": return "انْفَعَلَ يَنْفَعِلُ";
    case "5E": return "افْعَلَّ يَفْعَلُّ";
    case "6": return "اسْتَفْعَلَ يَسْتَفْعِلُ";
    default: return null;
  }
}

function guessTypeFromToken(token: string): FunctionalType | null {
  if (token.endsWith("ت") || token.endsWith("نا") || token.endsWith("وا") || token.endsWith("تم")) {
    return "Fi'il Madhi";
  }
  if (token.startsWith("ي") || token.startsWith("ت") || token.startsWith("أ") || token.startsWith("ن")) {
    return "Fi'il Mudhore'";
  }
  if (token.startsWith("ا") && !token.startsWith("است") && !token.startsWith("افتع")) {
    return "Fi'il Amr";
  }
  if (token.startsWith("م") && token.length >= 4) {
    return "Isim Fa'il";
  }
  if (token.length <= 4) {
    return "Fi'il Madhi";
  }
  return "Fi'il Mudhore'";
}

function guessDhomirFromToken(token: string): Dhomir | null {
  for (const { suffix, dhomir } of SUFFIX_DHOMIR_MAP) {
    if (token.endsWith(suffix) && token.length > suffix.length + 1) {
      return dhomir;
    }
  }
  if (token.startsWith("ي") && token.endsWith("ون")) return "Hum";
  if (token.startsWith("ت") && token.endsWith("ين")) return "Anti";
  if (token.startsWith("ت") && token.endsWith("ون")) return "Antum";
  if (token.startsWith("ت") && token.endsWith("ان")) return "Antuma";
  if (token.startsWith("ي")) return "Huwa";
  if (token.startsWith("ت")) return "Anta";
  if (token.startsWith("أ")) return "Ana";
  if (token.startsWith("ن")) return "Nahnu";
  return null;
}
