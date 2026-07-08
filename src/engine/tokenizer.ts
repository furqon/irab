/**
 * Arabic Sentence Tokenizer
 *
 * Splits Arabic sentences into tokens and handles common
 * prefixes (wa-, fa-, bi-, li-, sa-, ta-, ya-, na-) and
 * suffixes (subject pronouns).
 */

import { normalize } from "./normalizer";

/** A single token with its original and stripped forms */
export interface Token {
  /** Original token as it appeared in the sentence */
  original: string;
  /** Normalized form (diacritics removed, alef normalized) */
  normalized: string;
  /** The token with common prefixes/suffixes stripped for matching */
  stripped: string;
  /** Any prefix that was stripped */
  prefix: string;
  /** Any suffix that was stripped */
  suffix: string;
  /** Whether this looks like a known particle/stopword */
  isParticle: boolean;
}

// Common Arabic prefixes that can be stripped for matching
const PREFIXES = [
  "فس", "فا", "فل", "فب", "فك", "فه", // fa + extra
  "وب", "ول", "وك", "وه", "وا", "وس", // wa + extra
  "بال", "ب", // bi-
  "فل", "ف", // fa-
  "ول", "و", // wa-
  "ال", "ل", // li-
  "س", // sa- (future tense marker)
  "ت", // ta- (2nd/3rd person feminine prefix)
  "ي", // ya- (3rd person masculine prefix)
  "ن", // na- (1st person plural prefix)
  "أ", // a- (1st person singular prefix)
];

// Common Arabic suffixes that can be stripped for matching
const SUFFIXES = [
  "كما", "كم", "كن", // plural/dual object suffixes
  "ها", "هم", "هن", // 3rd person object suffixes
  "نا", "ني", // 1st person object suffixes
  "كة", "ك", // 2nd person object suffixes
  "ه", "ي", // 3rd/1st person object suffixes
  "ون", "ين", "ان", "ات", // plural/dual markers
  "تا", "ت", "تم", "تن", // past tense suffixes
  "وا", "و", // masculine plural
  "ن", // feminine plural / nunation
  "ا", // dual marker
];

// Common Arabic particles that should be identified as non-verbs
const PARTICLES = new Set([
  "هل", "لن", "لم", "لما", "لا", "ما", "إن", "أن", "لئن",
  "قد", "سوف", "لعل", "لكن", "حتى", "إلى", "على", "عن",
  "في", "من", "إذ", "إذا", "حيث", "بين", "عند", "مع", "مذ",
  "منذ", "ثم", "أو", "أم", "بل", "لا", "لكن", "كل", "بعض",
  "أي", "هذا", "هذه", "ذلك", "تلك", "هؤلاء", "الذي", "التي",
  "الذين", "اللذان", "اللتان",
]);

// Common prepositions prefixed with alif-lam
const PREFIXED_PARTICLES = [
  "فب", "فك", "فه",
  "وب", "وك", "وله",
  "بال", "بالا", "بما",
  "فبال", "فال", "فلل",
];

// Arabic definite article
const DEFINITE_ARTICLE_AL = "ال";
const DEFINITE_ARTICLE_L = "ل";

/**
 * Tokenize an Arabic sentence into words.
 * @param sentence - The Arabic sentence to tokenize
 * @returns Array of Token objects
 */
export function tokenize(sentence: string): Token[] {
  if (!sentence.trim()) return [];

  // Split by whitespace and common Arabic punctuation
  const rawTokens = sentence
    .replace(/[،؛\.!؟\-\u2013\u2014"\"''\(\)\[\]]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 0);

  return rawTokens.map((token) => {
    const normalized = normalize(token);

    // Check if it's a known particle
    if (PARTICLES.has(normalized)) {
      return {
        original: token,
        normalized,
        stripped: normalized,
        prefix: "",
        suffix: "",
        isParticle: true,
      };
    }

    // Check for prefixed particles
    for (const p of PREFIXED_PARTICLES) {
      if (normalized.startsWith(p) && normalized.length > p.length + 1) {
        return {
          original: token,
          normalized,
          stripped: normalized.slice(p.length),
          prefix: p,
          suffix: "",
          isParticle: false,
        };
      }
    }

    // Strip known suffixes first (longest match wins)
    let stripped = normalized;
    let suffix = "";
    for (const s of [...SUFFIXES].sort((a, b) => b.length - a.length)) {
      if (stripped.endsWith(s) && stripped.length > s.length + 1) {
        suffix = s;
        stripped = stripped.slice(0, -s.length);
        break;
      }
    }

    // Strip known prefixes (longest match wins)
    let prefix = "";
    for (const p of [...PREFIXES].sort((a, b) => b.length - a.length)) {
      if (stripped.startsWith(p) && stripped.length > p.length + 1) {
        prefix = p;
        stripped = stripped.slice(p.length);
        break;
      }
    }

    // If no prefix/suffix found, try stripping definite article
    if (!prefix && !suffix) {
      if (normalized.startsWith(DEFINITE_ARTICLE_AL) && normalized.length > 3) {
        prefix = DEFINITE_ARTICLE_AL;
        stripped = normalized.slice(2);
      } else if (normalized.startsWith(DEFINITE_ARTICLE_L) && normalized.length > 2) {
        prefix = DEFINITE_ARTICLE_L;
        stripped = normalized.slice(1);
      }
    }

    return {
      original: token,
      normalized,
      stripped,
      prefix,
      suffix,
      isParticle: false,
    };
  });
}
