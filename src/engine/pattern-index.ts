/**
 * Pattern Index Builder
 *
 * Builds a reverse-lookup index from @arabiyya/sarf conjugation data.
 * Keyed by the consonant skeleton of each conjugated form,
 * mapping to its chapter metadata (Wazan, root, tense, dhomir, form).
 */

import { sarfHelpers } from "@arabiyya/sarf";
import type { RumusCategory } from "./index";
import { normalize } from "./normalizer";

type DhomirType =
  | "Huwa" | "Huma" | "Hum"
  | "Hiya" | "Hunna"
  | "Anta" | "Antuma" | "Antum" | "Anti" | "Antunna"
  | "Ana" | "Nahnu";

const PRONOUN_MAP: Record<string, DhomirType> = {
  "\u0647\u064F\u0648\u064E": "Huwa",             // هُوَ
  "\u0647\u064F\u0645\u064E\u0627_\u0645\u064F\u0630\u064E\u0643\u0651\u064E\u0631": "Huma", // هُمَا_مُذَكَّر
  "\u0647\u064F\u0645\u0652": "Hum",               // هُمْ
  "\u0647\u0650\u064A\u064E": "Hiya",             // هِيَ
  "\u0647\u064F\u0645\u064E\u0627_\u0645\u064F\u0624\u064E\u0646\u0651\u064E\u062B": "Huma", // هُمَا_مُؤَنَّث
  "\u0647\u064F\u0646\u0651\u064E": "Hunna",      // هُنَّ
  "\u0623\u064E\u0646\u0652\u062A\u064E": "Anta", // أَنْتَ
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0645\u064E\u0627": "Antuma", // أَنْتُمَا
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0645\u0652": "Antum", // أَنْتُمْ
  "\u0623\u064E\u0646\u0652\u062A\u0650": "Anti", // أَنْتِ
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0646\u0651\u064E": "Antunna", // أَنْتُنَّ
  "\u0623\u064E\u0646\u064E\u0627": "Ana",        // أَنَا
  "\u0646\u064E\u062D\u0652\u0646\u064F": "Nahnu", // نَحْنُ
};

const FORM_TO_RUMUS: Record<string, RumusCategory> = {
  "1a": "3A", "1b": "3B", "1c": "3C", "1d": "3A", "1e": "3B", "1f": "3C",
  "2": "4A", "3": "4B", "4": "4C",
  "5": "5A", "6": "5B", "7": "5D", "8": "5C", "9": "5E",
  "10": "6",
};

type TenseType =
  | "Fi'il Madhi" | "Fi'il Mudhore'" | "Fi'il Amr"
  | "Mashdar" | "Isim Fa'il" | "Isim Maf'ul";

export interface PatternIndexEntry {
  chapterId: string;
  verbType: string;
  wazanTitle: string;
  formId: string;
  rootPattern: string;
  exampleRoot: string;
  exampleMeaning: string;
  tense: TenseType;
  dhomir: DhomirType | null;
  rumus: RumusCategory;
}

export type PatternIndex = Map<string, PatternIndexEntry[]>;

let cachedIndex: PatternIndex | null = null;

/** Property keys used by @arabiyya/sarf chapter objects (all WITHOUT diacritics) */
const K_SARF_KABIR = "\u0635\u0631\u0641 \u0643\u0628\u064A\u0631"; // صرف كبير
const K_MAARUF = "\u0645\u0639\u0631\u0648\u0641"; // معروف
const K_MAJHOUL = "\u0645\u062C\u0647\u0648\u0644"; // مجهول
const K_MADI = "\u0645\u0627\u0636\u064A"; // ماضي
const K_MUDARI = "\u0645\u0636\u0627\u0631\u0639"; // مضارع
const K_MARFU = "\u0645\u0631\u0641\u0648\u0639"; // مرفوع
const K_MANSOUB = "\u0645\u0646\u0635\u0648\u0628"; // منصوب
const K_MAJZOUM = "\u0645\u062C\u0632\u0648\u0645"; // مجزوم
const K_AMR = "\u0623\u0645\u0631"; // أمر
const K_MUSHTAQ = "\u0645\u0634\u062A\u0642"; // مشتق
const K_FAIL = "\u0641\u0627\u0639\u0644"; // فاعل
const K_MAFOOL = "\u0645\u0641\u0639\u0648\u0644"; // مفعول
const K_MASDAR = "\u0645\u0635\u062F\u0631"; // مصدر

/**
 * Root-to-Rumus map: built alongside the pattern index.
 * Maps normalized 3-letter roots to their known Rumus category.
 */
export type RootRumusMap = Map<string, RumusCategory>;

let cachedRootRumusMap: RootRumusMap | null = null;

/**
 * Build a map from 3-letter root → Rumus category.
 * Uses all chapter example roots from the @arabiyya/sarf library.
 * Where a root appears in multiple form variants, prefers the primary (shorter formId).
 */
export function buildRootRumusMap(): RootRumusMap {
  if (cachedRootRumusMap) return cachedRootRumusMap;

  const map: RootRumusMap = new Map();
  const verbTypes = ["sahih", "ajwaf", "naaqis", "mithaal"];

  console.log(`[PatternIndex] Building root→Rumus map from ${verbTypes.length} verb types...`);

  for (const verbType of verbTypes) {
    const chapters = sarfHelpers.getChaptersForType(verbType);
    if (!chapters || !(chapters as unknown[]).length) continue;

    for (const chapter of chapters) {
      const rootLetters = (chapter.root_letters as Array<Record<string, unknown>>) || [];
      const firstRoot = rootLetters[0];
      if (!firstRoot) continue;
      const rootArabic = firstRoot?.arabic as Record<string, string> || {};
      const root = Object.values(rootArabic).join("");
      if (!root || root.length < 3) continue;

      const formObj = chapter.form as Record<string, unknown> | undefined;
      const formEnglish = (formObj?.english as string) || "";
      const rumus = FORM_TO_RUMUS[formEnglish];
      if (!rumus) continue;

      // For Rumus 3 variants: prefer earlier form (1a over 1d, 1b over 1e, 1c over 1f)
      // Store the first (primary) mapping found
      if (!map.has(root)) {
        map.set(root, rumus);
      } else if (rumus.startsWith("3") && formEnglish.length === 2) {
        // Primary forms (1a, 1b, 1c) override secondary (1d, 1e, 1f)
        map.set(root, rumus);
      }
    }
  }

  cachedRootRumusMap = map;
  return map;
}

/**
 * Look up the expected Rumus category for a 3-letter root.
 */
export function lookupRootRumus(root: string): RumusCategory | null {
  const map = buildRootRumusMap();
  return map.get(root) || null;
}

export function getRootRumusMapSize(): number {
  return buildRootRumusMap().size;
}

export function buildPatternIndex(): PatternIndex {
  if (cachedIndex) return cachedIndex;

  const index: PatternIndex = new Map();
  const verbTypes = ["sahih", "ajwaf", "naaqis", "mithaal"];

  for (const verbType of verbTypes) {
    const chapters = sarfHelpers.getChaptersForType(verbType);
    if (!chapters || !(chapters as unknown[]).length) continue;

    for (const chapter of chapters) {
      processChapter(index, chapter, verbType);
    }
  }

  cachedIndex = index;
  // Warm up root->Rumus map
  buildRootRumusMap();
  return index;
}

function processChapter(
  index: PatternIndex,
  chapter: Record<string, unknown>,
  verbType: string,
): void {
  const chapterId = chapter.id as string;
  const formEnglish = ((chapter.form as Record<string, string>)?.english) || "";
  const wazanTitle = (chapter.title as string) || "";
  const rootLetters = (chapter.root_letters as Array<Record<string, unknown>>) || [];
  const firstRoot = rootLetters[0];
  const rootArabic = firstRoot?.arabic as Record<string, string> || {};
  const exampleRoot = Object.values(rootArabic).join("");
  const exampleMeaning = (firstRoot?.english as string) || "";

  const rootPattern = "\u0641\u0639\u0644"; // فعل
  const formId = formEnglish;
  const rumus = FORM_TO_RUMUS[formId] || "3A";

  const sarfKabir = chapter[K_SARF_KABIR] as Record<string, unknown> | undefined;
  if (!sarfKabir) return;

  const maaruf = sarfKabir[K_MAARUF] as Record<string, unknown> | undefined;
  if (maaruf) {
    processTable(index, maaruf[K_MADI] as Record<string, string> | undefined,
      chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
      "Fi'il Madhi");

    const mudari = maaruf[K_MUDARI] as Record<string, Record<string, string>> | undefined;
    if (mudari) {
      for (const mood of [K_MARFU, K_MANSOUB, K_MAJZOUM]) {
        processTable(index, mudari[mood],
          chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
          "Fi'il Mudhore'");
      }
    }

    processTable(index, maaruf[K_AMR] as Record<string, string> | undefined,
      chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
      "Fi'il Amr");
  }

  const majhoul = sarfKabir[K_MAJHOUL] as Record<string, unknown> | undefined;
  if (majhoul) {
    processTable(index, majhoul[K_MADI] as Record<string, string> | undefined,
      chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
      "Fi'il Madhi");

    const mudariJ = majhoul[K_MUDARI] as Record<string, Record<string, string>> | undefined;
    if (mudariJ) {
      for (const mood of [K_MARFU, K_MANSOUB, K_MAJZOUM]) {
        processTable(index, mudariJ[mood],
          chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
          "Fi'il Mudhore'");
      }
    }
  }

  const mushtaq = chapter[K_MUSHTAQ] as Record<string, unknown> | undefined;
  if (mushtaq) {
    const fail = mushtaq[K_FAIL] as Record<string, unknown> | undefined;
    if (fail) {
      processDerived(index, fail,
        chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
        "Isim Fa'il");
    }

    const mafool = mushtaq[K_MAFOOL] as Record<string, unknown> | undefined;
    if (mafool) {
      processDerived(index, mafool,
        chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
        "Isim Maf'ul");
    }

    const masdar = mushtaq[K_MASDAR] as string[] | undefined;
    if (masdar) {
      for (const form of masdar) {
        addToIndex(index, normalize(form),
          chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
          "Mashdar", null);
      }
    }
  }
}

function processTable(
  index: PatternIndex,
  table: Record<string, string> | undefined,
  chapterId: string, verbType: string, wazanTitle: string, formId: string,
  rootPattern: string, exampleRoot: string, exampleMeaning: string, rumus: RumusCategory,
  tense: TenseType,
): void {
  if (!table) return;

  for (const [pronoun, conjugatedForm] of Object.entries(table)) {
    const dhomir = PRONOUN_MAP[pronoun] || null;
    const normalized = normalize(conjugatedForm);
    if (normalized.length >= 2) {
      addToIndex(index, normalized,
        chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
        tense, dhomir);
    }
  }
}

function processDerived(
  index: PatternIndex,
  table: Record<string, unknown>,
  chapterId: string, verbType: string, wazanTitle: string, formId: string,
  rootPattern: string, exampleRoot: string, exampleMeaning: string, rumus: RumusCategory,
  tense: TenseType,
): void {
  for (const [, value] of Object.entries(table)) {
    if (typeof value === "string") {
      const normalized = normalize(value);
      if (normalized.length >= 2) {
        addToIndex(index, normalized,
          chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
          tense, null);
      }
    } else if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === "string") {
          const normalized = normalize(item);
          if (normalized.length >= 2) {
            addToIndex(index, normalized,
              chapterId, verbType, wazanTitle, formId, rootPattern, exampleRoot, exampleMeaning, rumus,
              tense, null);
          }
        }
      }
    }
  }
}

function addToIndex(
  index: PatternIndex,
  key: string,
  chapterId: string, verbType: string, wazanTitle: string, formId: string,
  rootPattern: string, exampleRoot: string, exampleMeaning: string, rumus: RumusCategory,
  tense: TenseType, dhomir: DhomirType | null,
): void {
  const entry: PatternIndexEntry = {
    chapterId, verbType, wazanTitle, formId, rootPattern,
    exampleRoot, exampleMeaning, rumus, tense, dhomir,
  };

  const existing = index.get(key);
  if (existing) {
    existing.push(entry);
  } else {
    index.set(key, [entry]);
  }
}

export function lookupInIndex(index: PatternIndex, normalized: string): PatternIndexEntry[] {
  return index.get(normalized) || [];
}

export function getIndexSize(index: PatternIndex): number {
  let count = 0;
  for (const [, entries] of index) {
    count += entries.length;
  }
  return count;
}

export function clearIndexCache(): void {
  cachedIndex = null;
  cachedRootRumusMap = null;
}
