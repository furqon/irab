/**
 * Arabic Text Normalizer
 *
 * Wraps arabic-utils to normalize Arabic text:
 * - Remove diacritics (tashkeel)
 * - Normalize Alef variants (أ, إ, آ → ا)
 * - Remove tatweel (kashida)
 * - Normalize Ta Marbuta (ة → ه)
 */

import { ArabicString } from "arabic-utils";

interface ArabicStringInstance {
  text: string;
  removeDiacritics(): string;
  normalizeAlef(): string;
  removeTatweel(): string;
  normalize(): string;
  stripNonLetters(): string;
}

/** Cast ArabicString to its callable signature */
const makeArabicString = ArabicString as (t: string) => ArabicStringInstance;

/**
 * Normalize Arabic text by removing diacritics and normalizing character variants.
 */
export function normalize(text: string): string {
  if (!text) return "";
  let result = makeArabicString(text).removeDiacritics();
  result = makeArabicString(result).normalizeAlef();
  result = makeArabicString(result).removeTatweel();
  // Normalize Ta Marbuta to Ha for better matching
  result = result.replace(/ة/g, "ه");
  return result;
}

/**
 * Remove only the diacritics (tashkeel), keeping variant letters as-is.
 */
export function removeDiacritics(text: string): string {
  if (!text) return "";
  return makeArabicString(text).removeDiacritics();
}

/**
 * Normalize Alef variants to bare Alef (ا).
 */
export function normalizeAlef(text: string): string {
  if (!text) return "";
  return makeArabicString(text).normalizeAlef();
}

/**
 * Extract the consonant skeleton of an Arabic word.
 */
export function consonantSkeleton(text: string): string {
  if (!text) return "";
  return makeArabicString(text).stripNonLetters();
}
