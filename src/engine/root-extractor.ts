/**
 * Root Extractor
 *
 * Extracts the 3-letter root (Akar Kata) from augmented words
 * by stripping augmentation letters based on the identified Wazan.
 */

import type { RumusCategory } from "./index";
import { normalize } from "./normalizer";

const WEAK_LETTERS = new Set(["ا", "و", "ي", "أ", "إ", "آ", "ئ", "ء"]);

/**
 * Extract the 3-letter root from a word given its Wazan pattern.
 */
export function extractRoot(
  word: string,
  wazanTitle: string | null,
  rumus: RumusCategory | null,
): string | null {
  if (!word || word.length < 2) return null;

  const cleanWord = normalize(word);

  if (wazanTitle) {
    return extractByPattern(cleanWord, wazanTitle);
  }

  if (rumus) {
    return extractByRumus(cleanWord, rumus);
  }

  if (cleanWord.length <= 4) {
    return cleanWord.slice(0, 3);
  }

  return null;
}

function extractByPattern(word: string, wazanTitle: string): string | null {
  const firstPattern = wazanTitle.split(/\s+/)[0];
  if (!firstPattern) return null;

  const patternClean = firstPattern.replace(/[ًٌٍَُِّْٰٖٕٓٔ]/g, "");
  const patternChars = [...patternClean];
  const wordChars = [...word];

  const rootPositions: Array<{ patternIndex: number; rootChar: "F" | "A" | "L" }> = [];

  for (let i = 0; i < patternChars.length; i++) {
    const char = patternChars[i];
    if (char === "ف") {
      rootPositions.push({ patternIndex: i, rootChar: "F" });
    } else if (char === "ع") {
      rootPositions.push({ patternIndex: i, rootChar: "A" });
    } else if (char === "ل") {
      rootPositions.push({ patternIndex: i, rootChar: "L" });
    }
  }

  if (rootPositions.length === 0) return null;

  const rootLetters: Record<string, string> = {};
  for (const rp of rootPositions) {
    if (rp.patternIndex < wordChars.length) {
      rootLetters[rp.rootChar] = wordChars[rp.patternIndex];
    }
  }

  const fa = rootLetters["F"] || "";
  const ain = rootLetters["A"] || "";
  const lam = rootLetters["L"] || "";

  return (fa && ain && lam) ? fa + ain + lam : null;
}

function extractByRumus(word: string, rumus: RumusCategory): string | null {
  switch (rumus) {
    case "3A": case "3B": case "3C":
      return word.length >= 3 ? word.slice(0, 3) : null;
    case "4A": // Fa''ala - e.g., علّم (root: علم)
      return word.length >= 3 ? word[0] + word[1] + word[2] : null;
    case "4B": // Faa'ala - e.g., قاتل (root: قتل)
      return word.length >= 4 ? word[0] + word[2] + word[3] : null;
    case "4C": // Af'ala - e.g., أكرم (root: كرم)
      return word.length >= 4 ? word[1] + word[2] + word[3] : null;
    case "4D":
      return word.length >= 3 ? word.slice(0, 3) : null;
    case "5A": // Tafa''ala - e.g., تعلّم (root: علم)
      return word.length >= 4 ? word[1] + word[2] + word[3] : null;
    case "5B": // Tafaa'ala - e.g., تخاصم (root: خصم)
      return word.length >= 5 ? word[1] + word[3] + word[4] : null;
    case "5C": // Ifta'ala - e.g., اجتهد (root: جهد)
      return word.length >= 5 ? word[1] + word[3] + word[4] : null;
    case "5D": // Inf'ala - e.g., انكسر (root: كسر)
      return word.length >= 5 ? word[2] + word[3] + word[4] : null;
    case "5E": // If'alla - e.g., احمرّ (root: حمر)
      return word.length >= 4 ? word[1] + word[2] + word[3] : null;
    case "6": // Istaf'ala - e.g., استغفر (root: غفر)
      return word.length >= 6 ? word[3] + word[4] + word[5] : null;
    default:
      return word.length >= 3 ? word.slice(0, 3) : null;
  }
}

export function isValidRoot(root: string | null): root is string {
  if (!root || root.length < 2 || root.length > 5) return false;
  const consonantCount = [...root].filter((c) => !WEAK_LETTERS.has(c)).length;
  return consonantCount >= 2;
}

export function guessRoot(word: string): string | null {
  const clean = normalize(word);
  if (clean.length < 3) return null;
  if (clean.length <= 4) {
    return clean.slice(0, 3);
  }
  const trimmed = clean
    .replace(/^[أتيسن]/, "")
    .replace(/[وناتايكمهمنا]$/, "");
  if (trimmed.length >= 3) {
    return trimmed.slice(0, 3);
  }
  return clean.slice(0, 3);
}
