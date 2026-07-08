/**
 * Tashrif Lookup
 *
 * Retrieves the full Tashrif Ishthilahi (8-form morphological paradigm)
 * from @arabiyya/sarf chapter data, with Indonesian meanings.
 *
 * The 8 standard forms:
 *   1. Fi'il Madhi      – Past tense verb
 *   2. Fi'il Mudhori'   – Present/future verb
 *   3. Fi'il Amr        – Command
 *   4. Fi'il Nahi       – Prohibition (derived from Mudhori' Majzum)
 *   5. Mashdar          – Verbal noun
 *   6. Isim Fa'il       – Active participle
 *   7. Isim Maf'ul      – Passive participle
 *   8. Zamani (Zarf)    – Time/place noun
 */

import { sarfHelpers } from "@arabiyya/sarf";
import { removeDiacritics } from "./normalizer";
import { getRumusByFormId } from "./rumus-mapper";
import type { RumusCategory } from "./index";

/** A single conjugation row: one pronoun → one conjugated form */
export interface ConjugationRow {
  pronoun: string;
  pronounId: string;
  arabic: string;
  normalized: string;
}

/** A tense table with all 13 dhomir conjugations */
export interface TenseTable {
  label: string;
  labelArabic: string;
  rows: ConjugationRow[];
}

/** A derived noun form (masdar, isim fa'il, isim maf'ul) */
export interface DerivedForm {
  label: string;
  labelArabic: string;
  arabic: string[];
  meaning?: string;
}

/** Full Tashrif Ishthilahi data for one chapter */
export interface TashrifData {
  chapterId: string;
  wazanTitle: string;
  verbType: string;
  formId: string;
  rumus: RumusCategory;
  rumusName: string;
  rumusDescription: string;
  exampleRoot: string;
  /** 1. Fi'il Madhi – Active past tense */
  madhi: TenseTable | null;
  /** 2. Fi'il Mudhori' – Active present (Marfu' / indicative) */
  mudhori: TenseTable | null;
  /** 3. Fi'il Amr – Command */
  amr: TenseTable | null;
  /** 4. Fi'il Nahi – Prohibition (derived from Mudhori' Majzum) */
  nahi: TenseTable | null;
  /** 5. Mashdar – Verbal noun */
  masdar: DerivedForm | null;
  /** 6. Isim Fa'il – Active participle */
  isimFail: DerivedForm | null;
  /** 7. Isim Maf'ul – Passive participle */
  isimMaful: DerivedForm | null;
  /** 8. Zamani – Time/place noun (if available) */
  zamani: DerivedForm | null;
}

/** Pronoun map for conjugation table display */
const PRONOUN_DISPLAY: Record<string, { id: string; label: string }> = {
  "\u0647\u064F\u0648\u064E":              { id: "Huwa",   label: "هُوَ" },
  "\u0647\u064F\u0645\u064E\u0627_\u0645\u064F\u0630\u064E\u0643\u0651\u064E\u0631": { id: "HumaM",  label: "هُمَا (مُذَكَّر)" },
  "\u0647\u064F\u0645\u0652":              { id: "Hum",    label: "هُمْ" },
  "\u0647\u0650\u064A\u064E":              { id: "Hiya",   label: "هِيَ" },
  "\u0647\u064F\u0645\u064E\u0627_\u0645\u064F\u0624\u064E\u0646\u0651\u064E\u062B": { id: "HumaF",  label: "هُمَا (مُؤَنَّث)" },
  "\u0647\u064F\u0646\u0651\u064E":        { id: "Hunna",  label: "هُنَّ" },
  "\u0623\u064E\u0646\u0652\u062A\u064E":   { id: "Anta",   label: "أَنْتَ" },
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0645\u064E\u0627": { id: "Antuma", label: "أَنْتُمَا" },
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0645\u0652": { id: "Antum",  label: "أَنْتُمْ" },
  "\u0623\u064E\u0646\u0652\u062A\u0650":   { id: "Anti",   label: "أَنْتِ" },
  "\u0623\u064E\u0646\u0652\u062A\u064F\u0646\u0651\u064E": { id: "Antunna", label: "أَنْتُنَّ" },
  "\u0623\u064E\u0646\u064E\u0627":         { id: "Ana",    label: "أَنَا" },
  "\u0646\u064E\u062D\u0652\u0646\u064F":    { id: "Nahnu",  label: "نَحْنُ" },
};

/** Short pronoun labels for display */
const PRONOUN_SHORT: Record<string, string> = {
  "Huwa": "هُوَ", "HumaM": "هُمَا", "Hum": "هُمْ",
  "Hiya": "هِيَ", "HumaF": "هُمَا", "Hunna": "هُنَّ",
  "Anta": "أَنْتَ", "Antuma": "أَنْتُمَا", "Antum": "أَنْتُمْ",
  "Anti": "أَنْتِ", "Antunna": "أَنْتُنَّ",
  "Ana": "أَنَا", "Nahnu": "نَحْنُ",
};

/** Amr (command) only has 5 pronouns */
const AMR_PRONOUNS = ["Anta", "Antuma", "Antum", "Anti", "Antunna"];

/** Property keys matching @arabiyya/sarf data */
const K_SARF_KABIR  = "\u0635\u0631\u0641 \u0643\u0628\u064A\u0631";
const K_MAARUF     = "\u0645\u0639\u0631\u0648\u0641";
const K_MADI       = "\u0645\u0627\u0636\u064A";
const K_MUDARI     = "\u0645\u0636\u0627\u0631\u0639";
const K_MARFU      = "\u0645\u0631\u0641\u0648\u0639";
const K_MAJZOUM    = "\u0645\u062C\u0632\u0648\u0645";
const K_AMR        = "\u0623\u0645\u0631";
const K_MUSHTAQ    = "\u0645\u0634\u062A\u0642";
const K_FAIL       = "\u0641\u0627\u0639\u0644";
const K_MAFOOL     = "\u0645\u0641\u0639\u0648\u0644";
const K_MASDAR     = "\u0645\u0635\u062F\u0631";
const K_ZARF       = "\u0638\u0631\u0641";

/**
 * Normalize a key by removing diacritics for lookups.
 */
function cleanKey(key: string): string {
  return key.replace(/[ًٌٍَُِّْٰٖ]/g, "");
}

/**
 * Resolve the Arabic key by matching against the data's actual keys.
 * The library may use keys with or without certain diacritics.
 */
function findKey(data: Record<string, unknown>, expected: string): string | null {
  if (data[expected] !== undefined) return expected;
  const clean = cleanKey(expected);
  for (const k of Object.keys(data)) {
    if (cleanKey(k) === clean) return k;
  }
  return null;
}

/**
 * Build a TenseTable from a raw pronoun→arabic object.
 */
function buildTenseTable(
  data: Record<string, string> | undefined,
  label: string,
  labelArabic: string,
  filterPronouns?: string[],
): TenseTable | null {
  if (!data || Object.keys(data).length === 0) return null;

  const rows: ConjugationRow[] = [];
  for (const [rawPronoun, arabic] of Object.entries(data)) {
    if (!arabic || typeof arabic !== "string") continue;

    const display = PRONOUN_DISPLAY[rawPronoun];
    const pronounId = display?.id || rawPronoun;
    const pronounLabel = display?.label || rawPronoun;

    if (filterPronouns && !filterPronouns.includes(pronounId)) continue;

    rows.push({
      pronoun: pronounLabel,
      pronounId,
      arabic,
      normalized: removeDiacritics(arabic),
    });
  }

  if (rows.length === 0) return null;
  return { label, labelArabic, rows };
}

/**
 * Extract a DerivedForm from a raw mushtaq section.
 */
function extractDerivedForm(
  section: Record<string, unknown> | string[] | string | undefined,
  label: string,
  labelArabic: string,
): DerivedForm | null {
  if (!section) return null;

  const forms: string[] = [];

  if (typeof section === "string") {
    forms.push(section);
  } else if (Array.isArray(section)) {
    for (const item of section) {
      if (typeof item === "string") forms.push(item);
    }
  } else if (typeof section === "object") {
    // Object with gender/number structure (Isim Fa'il / Isim Maf'ul)
    for (const [, value] of Object.entries(section)) {
      if (typeof value === "string") {
        forms.push(value);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          // Handle { مُذَكَّر: {"مُفْرَد": ..., ...}, مُؤَنَّث: {...} }
          if (typeof item === "object" && item !== null) {
            for (const [, v] of Object.entries(item as Record<string, unknown>)) {
              if (typeof v === "string") forms.push(v);
            }
          } else if (typeof item === "string") {
            forms.push(item);
          }
        }
      } else if (typeof value === "object" && value !== null) {
        for (const [, v] of Object.entries(value as Record<string, unknown>)) {
          if (typeof v === "string") forms.push(v);
          else if (Array.isArray(v)) {
            for (const item of v) {
              if (typeof item === "string") forms.push(item);
            }
          }
        }
      }
    }
  }

  if (forms.length === 0) return null;
  return { label, labelArabic, arabic: [...new Set(forms)] };
}

/**
 * Extract all derived noun forms from the مشتق (mushtaq) section.
 */
function extractMushtaq(
  mushtaq: Record<string, unknown> | undefined,
): {
  masdar: DerivedForm | null;
  isimFail: DerivedForm | null;
  isimMaful: DerivedForm | null;
  zamani: DerivedForm | null;
} {
  if (!mushtaq) {
    return { masdar: null, isimFail: null, isimMaful: null, zamani: null };
  }

  const masdarKey  = findKey(mushtaq, K_MASDAR);
  const failKey    = findKey(mushtaq, K_FAIL);
  const mafoolKey  = findKey(mushtaq, K_MAFOOL);
  const zarfKey    = findKey(mushtaq, K_ZARF);

  return {
    masdar: extractDerivedForm(
      masdarKey ? (mushtaq[masdarKey] as string[] | undefined) : undefined,
      "Mashdar", "مَصْدَر",
    ),
    isimFail: extractDerivedForm(
      failKey ? (mushtaq[failKey] as Record<string, unknown> | undefined) : undefined,
      "Isim Fa'il", "اِسْمُ فَاعِلٍ",
    ),
    isimMaful: extractDerivedForm(
      mafoolKey ? (mushtaq[mafoolKey] as Record<string, unknown> | undefined) : undefined,
      "Isim Maf'ul", "اِسْمُ مَفْعُولٍ",
    ),
    zamani: extractDerivedForm(
      zarfKey ? (mushtaq[zarfKey] as Record<string, unknown> | undefined) : undefined,
      "Zamani (Zarf)", "ظرف زمان ومكان",
    ),
  };
}

/**
 * Retrieve the full Tashrif Ishthilahi data for a given chapter.
 *
 * @param chapterId - The chapter identifier (e.g., "sahih/nasara")
 * @returns TashrifData or null if chapter not found
 */
export function getTashrifByChapterId(chapterId: string): TashrifData | null {
  try {
    // Split "sahih/nasara" into type and chapter name
    const parts = chapterId.split("/");
    const verbType = parts[0];

    // Get the chapter data
    const chapters = sarfHelpers.getChaptersForType(verbType);
    if (!chapters || !(chapters as unknown[]).length) return null;

    const chapter = (chapters as Array<Record<string, unknown>>).find(
      (ch) => ch.id === chapterId,
    );
    if (!chapter) return null;

    const wazanTitle = (chapter.title as string) || "";
    const formEnglish = ((chapter.form as Record<string, string>)?.english) || "";
    const rootLetters = (chapter.root_letters as Array<Record<string, unknown>>) || [];
    const firstRoot = rootLetters[0];
    const rootArabic = firstRoot?.arabic as Record<string, string> || {};
    const exampleRoot = Object.values(rootArabic).join("");

    const rumusData = getRumusByFormId(formEnglish);
    const rumus: RumusCategory = rumusData?.category || "3A";
    const rumusName = rumusData?.name || getRumusNameFallback(rumus);
    const rumusDescription = rumusData?.description || "";

    const sarfKabir = chapter[K_SARF_KABIR] as Record<string, unknown> | undefined;
    if (!sarfKabir) {
      // Return minimal data without conjugations
      return {
        chapterId, wazanTitle, verbType, formId: formEnglish,
        rumus, rumusName, rumusDescription, exampleRoot,
        madhi: null, mudhori: null, amr: null, nahi: null,
        masdar: null, isimFail: null, isimMaful: null, zamani: null,
      };
    }

    const maaruf = sarfKabir[K_MAARUF] as Record<string, unknown> | undefined;

    // Extract active voice conjugations
    let madhi: TenseTable | null = null;
    let mudhori: TenseTable | null = null;
    let amr: TenseTable | null = null;
    let nahi: TenseTable | null = null;

    if (maaruf) {
      // Fi'il Madhi (past active)
      const madiKey = findKey(maaruf, K_MADI);
      madhi = buildTenseTable(
        madiKey ? (maaruf[madiKey] as Record<string, string> | undefined) : undefined,
        "Fi'il Madhi", "فِعْلُ الْمَاضِي",
      );

      // Fi'il Mudhori' (present active, Marfu' indicative)
      const mudariKey = findKey(maaruf, K_MUDARI);
      const mudari = mudariKey
        ? (maaruf[mudariKey] as Record<string, Record<string, string>> | undefined)
        : undefined;
      if (mudari) {
        const marfuKey = findKey(mudari, K_MARFU);
        mudhori = buildTenseTable(
          marfuKey ? mudari[marfuKey] : undefined,
          "Fi'il Mudhori' (Marfu')", "فِعْلُ الْمُضَارِع الْمَرْفُوع",
        );

        // Fi'il Nahi = لا + Mudhori' Majzum
        const majzumKey = findKey(mudari, K_MAJZOUM);
        const majzumData = majzumKey ? mudari[majzumKey] : undefined;
        if (majzumData) {
          nahi = buildNahiFromMajzum(majzumData);
        }
      }

      // Fi'il Amr (command)
      const amrKey = findKey(maaruf, K_AMR);
      if (amrKey) {
        const amrRaw = maaruf[amrKey];
        if (typeof amrRaw === "object" && amrRaw !== null) {
          amr = buildTenseTable(
            amrRaw as Record<string, string>,
            "Fi'il Amr", "فِعْلُ الْأَمْرِ",
            AMR_PRONOUNS,
          );
        }
      }
    }

    // Extract derived nouns from مشتق
    const mushtaqKey = findKey(chapter as unknown as Record<string, unknown>, K_MUSHTAQ);
    const mushtaq = mushtaqKey
      ? ((chapter as unknown as Record<string, unknown>)[mushtaqKey] as Record<string, unknown> | undefined)
      : undefined;
    const { masdar, isimFail, isimMaful, zamani } = extractMushtaq(mushtaq);

    return {
      chapterId, wazanTitle, verbType, formId: formEnglish,
      rumus, rumusName, rumusDescription, exampleRoot,
      madhi, mudhori, amr, nahi,
      masdar, isimFail, isimMaful, zamani,
    };
  } catch (error) {
    console.error(`[Tashrif] Error loading chapter ${chapterId}:`, error);
    return null;
  }
}

/**
 * Build a Nahi (prohibition) table from the Mudhori' Majzum forms.
 * Nahi = "لا" + Majzum form.
 */
function buildNahiFromMajzum(
  majzumData: Record<string, string>,
): TenseTable | null {
  const rows: ConjugationRow[] = [];
  for (const [rawPronoun, arabic] of Object.entries(majzumData)) {
    if (!arabic || typeof arabic !== "string") continue;
    const display = PRONOUN_DISPLAY[rawPronoun];
    const pronounId = display?.id || rawPronoun;
    const pronounLabel = display?.label || rawPronoun;

    rows.push({
      pronoun: pronounLabel,
      pronounId,
      arabic: "\u0644\u0627 " + arabic, // لا + majzum
      normalized: "la " + removeDiacritics(arabic),
    });
  }
  if (rows.length === 0) return null;
  return { label: "Fi'il Nahi", labelArabic: "فِعْلُ النَّهْيِ", rows };
}

function getRumusNameFallback(rumus: RumusCategory): string {
  const names: Record<RumusCategory, string> = {
    "3A": "Fa'ala - Yaf'alu",
    "3B": "Fa'ala - Yaf'ilu",
    "3C": "Fa'ala - Yaf'alu (fathah)",
    "4A": "Fa''ala",
    "4B": "Faa'ala",
    "4C": "Af'ala",
    "4D": "Fa'lala",
    "5A": "Tafa''ala",
    "5B": "Tafaa'ala",
    "5C": "Ifta'ala",
    "5D": "Inf'ala",
    "5E": "If'alla",
    "6": "Istaf'ala",
  };
  return names[rumus] || "";
}

/**
 * Get short pronoun labels for display.
 */
export function getPronounShort(pronounId: string): string {
  return PRONOUN_SHORT[pronounId] || pronounId;
}
