This requirement document is designed to guide an AI or developer in building the **Arabic-to-Indonesian Morphological and Syntactic Analyzer** using Node.js, based on the systematic rules found in the "Al-Arabiyyah Al-Qaribah" manual.

***

# Project Requirement Document: Arabic-to-Indonesian Translator & Analyzer

## 1. Project Overview
The objective is to develop a Node.js application that decomposes Arabic sentences to identify the morphological pattern (**Wazan**), the root word (**Akar Kata**), the meaning in Indonesian, and the general grammatical case (**I'rob**).

## 2. Core Functional Modules

### A. Tokenizer
*   **Requirement:** Split the input Arabic sentence into individual words (tokens).
*   **Logic:** Handle prefixes (like *wa*, *fa*, *bi*) and suffixes that are common in Arabic syntax.

### B. Morphological Analyzer (Tashrif Engine)
This is the core "engine" based on the "Rumus" (formulas) provided in the source material.
*   **Pattern Matching (Tashrif Ishthilahi):** Identify which formula (3, 4, 5, or 6) a word belongs to.
    *   **Rumus 3 (Basic):** Patterns like *Fa'ala - Yaf'alu* (3A), *Fa'ala - Yaf'ilu* (3B), and *Fa'ala - Yaf'ulu* (3C).
    *   **Rumus 4 (1-Letter Increment):** Patterns including *Fa''ala* (4A/Tasydid), *Faa'ala* (4B/Alif), *Af'ala* (4C/Hamzah), and *Fa'lala* (4D/4-letter base).
    *   **Rumus 5 (2-Letter Increment):** Patterns like *Tafa''ala* (5A), *Tafaa'ala* (5B), *Ifta'ala* (5C), *Inf'ala* (5D), and *If'alla* (5E).
    *   **Rumus 6 (3-Letter Increment):** Pattern *Istaf'ala*.
*   **Functional Identification:** Determine the word's role among the 8 standard forms: *Fi'il Madhi, Mudhore', Amer, Nahi, Mashdar, Isim Fa'il, Isim Maf'ul,* or *Zamami*.
*   **Personalization (Tashrif Lughowi):** Analyze suffixes to determine the subject/pronoun (Dhomir), such as identifying if a verb is for "He" (*Huwa*), "They" (*Hum*), "I" (*Ana*), etc.

### C. Stemmer (Root Extraction)
*   **Requirement:** Extract the 3-letter root (*Fa- 'Ain- Lam*) from augmented words.
*   **Logic:** Strip away the increments defined in Rumus 4, 5, and 6 to find the entry word for the dictionary.

### D. Semantic Translation Engine
*   **Requirement:** Translate the root word and modify the meaning based on the Wazan.
*   **Logic:** 
    *   If Root = *N-Sh-R* (To help) and Wazan = 4A (Augmented/Tasydid), meaning becomes "To Christianize" [Source history].
    *   Wazan 4B implies "reciprocal action" (e.g., *Syaawara* = to deliberate with each other).

### E. I'rob Analyzer (Basic Syntax)
*   **Requirement:** Determine the grammatical state based on the final harakat (vowel) [Dokumen context].
*   **Logic:**
    *   Identify sentence type: *Jumla Ismiyyah* (starting with a noun) or *Jumla Fi'liyyah* (starting with a verb/question).
    *   Determine status: *Marfu* (Subject/Predicate), *Manshub* (Object), or *Majrur* (after prepositions).

## 3. Technical Specifications
*   **Environment:** Node.js.
*   **Database Structure (JSON/NoSQL):**
    *   **Roots Table:** `id, root_arabic, meaning_id`.
    *   **Wazan Table:** `formula_id (3A-6), pattern_structure, meaning_modifier_logic`.
    *   **Conjugation Table:** `suffix/prefix, dhomir_mapping`.

## 4. Instructing the AI (Instruction Prompt)
"Act as a Node.js developer and Arabic linguist. Use the **Rumus 3 to Rumus 6** logic from 'Al-Arabiyyah Al-Qaribah' to create a parser. When a user inputs an Arabic word like 'يستغفر' (Yastaghfiru), your code must:
1.  Identify it as **Rumus 6** (Istaf'ala pattern).
2.  Extract the root **G-F-R** (غفر).
3.  Identify it as **Fi'il Mudhore'** (Present tense).
4.  Map the dhomir as **Dia L/1** (He).
5.  Return the meaning: 'He is asking for forgiveness' (Dia sedang memohon ampun)."

## 5. Reference Data from Source
*   **Wazan Summary:** Pages 45-47 of the source document provide the mathematical templates for all patterns.
*   **Isim Patterns:** Use the table for *Isim Fa'il* and *Isim Maf'ul* variations (Singular, Dual, Plural) to identify noun cases.