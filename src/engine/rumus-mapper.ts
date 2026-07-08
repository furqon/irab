/**
 * Rumus Mapper
 *
 * Maps @arabiyya/sarf form IDs and Wazan titles to Rumus categories (3A-6).
 * Also provides helper functions for working with Rumus metadata.
 */

import type { RumusCategory } from "./index";

/** Metadata about a Rumus category */
export interface RumusInfo {
  category: RumusCategory;
  name: string;
  description: string;
  patternTemplate: string;
  extraLetters: number;
  example: string;
}

/** Complete mapping from form ID to Rumus info */
const RUMUS_MAP: Record<string, RumusInfo> = {
  "1a": { category: "3A", name: "Fa'ala - Yaf'alu", description: "3 huruf dasar, fathah", patternTemplate: "فَعَلَ يَفْعُلُ", extraLetters: 0, example: "نَصَرَ" },
  "1b": { category: "3B", name: "Fa'ala - Yaf'ilu", description: "3 huruf dasar, kasrah", patternTemplate: "فَعَلَ يَفْعِلُ", extraLetters: 0, example: "ضَرَبَ" },
  "1c": { category: "3C", name: "Fa'ala - Yaf'alu (fathah)", description: "3 huruf dasar, fathah-fathah", patternTemplate: "فَعَلَ يَفْعَلُ", extraLetters: 0, example: "فَتَحَ" },
  "1d": { category: "3A", name: "Fa'ila - Yaf'alu", description: "3 huruf dasar, kasrah-fathah", patternTemplate: "فَعِلَ يَفْعَلُ", extraLetters: 0, example: "سَمِعَ" },
  "1e": { category: "3B", name: "Fa'ila - Yaf'ilu", description: "3 huruf dasar, kasrah-kasrah", patternTemplate: "فَعِلَ يَفْعِلُ", extraLetters: 0, example: "حَسِبَ" },
  "1f": { category: "3C", name: "Fa'ula - Yaf'ulu", description: "3 huruf dasar, dhammah", patternTemplate: "فَعُلَ يَفْعُلُ", extraLetters: 0, example: "كَرُمَ" },
  "2":  { category: "4A", name: "Fa''ala", description: "Tasydid pada 'ain", patternTemplate: "فَعَّلَ يُفَعِّلُ", extraLetters: 1, example: "فَعَّلَ" },
  "3":  { category: "4B", name: "Faa'ala", description: "Alif setelah fa", patternTemplate: "فَاعَلَ يُفَاعِلُ", extraLetters: 1, example: "فَاعَلَ" },
  "4":  { category: "4C", name: "Af'ala", description: "Hamzah tambahan di depan", patternTemplate: "أَفْعَلَ يُفْعِلُ", extraLetters: 1, example: "أَفْعَلَ" },
  "5":  { category: "5A", name: "Tafa''ala", description: "Ta di depan + tasydid", patternTemplate: "تَفَعَّلَ يَتَفَعَّلُ", extraLetters: 2, example: "تَفَعَّلَ" },
  "6":  { category: "5B", name: "Tafaa'ala", description: "Ta di depan + alif", patternTemplate: "تَفَاعَلَ يَتَفَاعَلُ", extraLetters: 2, example: "تَفَاعَلَ" },
  "7":  { category: "5D", name: "Inf'ala", description: "Alif + nun di depan", patternTemplate: "انْفَعَلَ يَنْفَعِلُ", extraLetters: 2, example: "انْفَعَلَ" },
  "8":  { category: "5C", name: "Ifta'ala", description: "Alif + ta setelah 'ain", patternTemplate: "افْتَعَلَ يَفْتَعِلُ", extraLetters: 2, example: "افْتَعَلَ" },
  "9":  { category: "5E", name: "If'alla", description: "Tasydid pada lam", patternTemplate: "افْعَلَّ يَفْعَلُّ", extraLetters: 2, example: "افْعَلَّ" },
  "10": { category: "6", name: "Istaf'ala", description: "Alif + sin + ta di depan", patternTemplate: "اسْتَفْعَلَ يَسْتَفْعِلُ", extraLetters: 3, example: "اسْتَفْعَلَ" },
};

/** 4-letter base verbs (Rumus 4D) */
const RUMUS_4D_PATTERNS = [
  "فَعْلَلَ", "فَعْلَل", "يُفَعْلِلُ", "يُفَعْلِل",
  "فَعْلَلَةً", "فِعْلَالًا",
];

/**
 * Get Rumus info for a given form ID.
 * @param formId - Form identifier (e.g., "1a", "2", "10")
 * @returns RumusInfo or null if not found
 */
export function getRumusByFormId(formId: string): RumusInfo | null {
  return RUMUS_MAP[formId] || null;
}

/**
 * Determine Rumus category from a Wazan title string.
 * Uses pattern matching on the Arabic title.
 * @param wazanTitle - Wazan title (e.g., "فَعَلَ يَفْعُلُ")
 * @returns RumusInfo if identified, null otherwise
 */
export function detectRumusFromTitle(wazanTitle: string): RumusInfo | null {
  if (!wazanTitle) return null;

  // Normalize: remove diacritics for pattern matching
  const clean = wazanTitle.replace(/[ًٌٍَُِّْ]/g, "");

  // Check for specific patterns (from most specific to least)
  if (clean.includes("اسْتَفْعَلَ") || clean.includes("استفعل")) {
    return RUMUS_MAP["10"];
  }
  if (clean.includes("افْعَلَّ") || clean.includes("افعل")) {
    return RUMUS_MAP["9"];
  }
  if (clean.includes("افْتَعَلَ") || clean.includes("افتع")) {
    return RUMUS_MAP["8"];
  }
  if (clean.includes("انْفَعَلَ") || clean.includes("انفعل")) {
    return RUMUS_MAP["7"];
  }
  if (clean.includes("تَفَاعَلَ") || clean.includes("تفاع")) {
    return RUMUS_MAP["6"];
  }
  if (clean.includes("تَفَعَّلَ") || clean.includes("تفعل")) {
    return RUMUS_MAP["5"];
  }
  if (clean.includes("أَفْعَلَ") || clean.startsWith("أَفْعَلَ") || clean.startsWith("افعل")) {
    return RUMUS_MAP["4"];
  }
  if (clean.includes("فَاعَلَ")) {
    return RUMUS_MAP["3"];
  }
  if (clean.includes("فَعَّلَ") || clean.includes("فعّل")) {
    return RUMUS_MAP["2"];
  }

  // Check for 4-letter patterns (Rumus 4D)
  for (const pattern of RUMUS_4D_PATTERNS) {
    if (clean.includes(pattern)) {
      return { category: "4D", name: "Fa'lala", description: "4 huruf dasar", patternTemplate: wazanTitle, extraLetters: 1, example: "" };
    }
  }

  // Must be Rumus 3 variant
  if (clean.includes("فَعَلَ") || clean.includes("فعل")) {
    if (clean.includes("يَفْعُلُ")) return RUMUS_MAP["1a"];
    if (clean.includes("يَفْعِلُ")) return RUMUS_MAP["1b"];
    if (clean.includes("يَفْعَلُ") && clean.includes("فَعِلَ")) return RUMUS_MAP["1d"];
    if (clean.includes("فَعُلَ") || clean.includes("فعُل")) return RUMUS_MAP["1f"];
    if (clean.includes("يَفْعَلُ")) return RUMUS_MAP["1c"];
    return RUMUS_MAP["1a"];
  }

  return null;
}

/**
 * Get the number of extra/augmentation letters for a Rumus category.
 * @param rumus - Rumus category
 * @returns Number of extra letters (0 for Rumus 3, 1 for Rumus 4, etc.)
 */
export function getExtraLetterCount(rumus: RumusCategory): number {
  switch (rumus) {
    case "3A": case "3B": case "3C": return 0;
    case "4A": case "4B": case "4C": case "4D": return 1;
    case "5A": case "5B": case "5C": case "5D": case "5E": return 2;
    case "6": return 3;
  }
}

/**
 * Get all Rumus info entries.
 */
export function getAllRumus(): RumusInfo[] {
  return Object.values(RUMUS_MAP);
}

/**
 * Get the display color for a Rumus category (for UI).
 */
export function getRumusColor(rumus: RumusCategory | null): string {
  switch (rumus) {
    case "3A": case "3B": case "3C": return "blue";
    case "4A": case "4B": case "4C": case "4D": return "emerald";
    case "5A": case "5B": case "5C": case "5D": case "5E": return "amber";
    case "6": return "purple";
    default: return "gray";
  }
}

/**
 * Get a human-readable name for the Rumus in Indonesian.
 */
export function getRumusIndonesian(rumus: RumusCategory | null): string {
  switch (rumus) {
    case "3A": return "3 Huruf Dasar (Fa'ala - Yaf'alu)";
    case "3B": return "3 Huruf Dasar (Fa'ala - Yaf'ilu)";
    case "3C": return "3 Huruf Dasar (Fa'ala - Yaf'ulu)";
    case "4A": return "1 Tambahan: Tasydid (Fa''ala)";
    case "4B": return "1 Tambahan: Alif (Faa'ala)";
    case "4C": return "1 Tambahan: Hamzah (Af'ala)";
    case "4D": return "4 Huruf Dasar (Fa'lala)";
    case "5A": return "2 Tambahan: Ta + Tasydid (Tafa''ala)";
    case "5B": return "2 Tambahan: Ta + Alif (Tafaa'ala)";
    case "5C": return "2 Tambahan: Ifta'ala";
    case "5D": return "2 Tambahan: Inf'ala";
    case "5E": return "2 Tambahan: If'alla";
    case "6": return "3 Tambahan: Istaf'ala";
    default: return "Tidak Diketahui";
  }
}
