# Stage 1 Approach Assessment: Arabic-to-Indonesian Wazan Analyzer

## 1. Overview

Stage 1 focuses on building a **paste-sentence → Wazan breakdown** application. The user inputs an Arabic sentence, and the system tokenizes it, then performs morphological analysis to identify each word's **Wazan (morphological pattern)**, **root (Akar Kata)**, **tense/form**, and **basic Indonesian meaning**.

This assessment evaluates the available options, recommends a technical approach, and outlines an implementation plan.

---

## 2. Understanding the Rumus System (from book.pdf & requirement_01.md)

The "Al-Arabiyyah Al-Qaribah" manual defines a systematic Wazan classification system:

| Rumus | Category | Example Patterns | Description |
|-------|----------|-----------------|-------------|
| **Rumus 3** | Basic (3-letter) | 3A: Fa'ala - Yaf'alu | Base trilateral verb forms |
| | | 3B: Fa'ala - Yaf'ilu | |
| | | 3C: Fa'ala - Yaf'ulu | |
| **Rumus 4** | 1-Letter Increment | 4A: Fa''ala (Tasydid) | Augmented with 1 extra letter |
| | | 4B: Faa'ala (Alif) | |
| | | 4C: Af'ala (Hamzah) | |
| | | 4D: Fa'lala (4-letter base) | |
| **Rumus 5** | 2-Letter Increment | 5A: Tafa''ala | Augmented with 2 extra letters |
| | | 5B: Tafaa'ala | |
| | | 5C: Ifta'ala | |
| | | 5D: Inf'ala | |
| | | 5E: If'alla | |
| **Rumus 6** | 3-Letter Increment | 6: Istaf'ala | Augmented with 3 extra letters |

Each word is analyzed across three dimensions:
- **Tashrif Ishthilahi** (Pattern identification) → Which Rumus?
- **Functional identification** → Fi'il Madhi, Mudhore', Amer, Nahi, Mashdar, Isim Fa'il, Isim Maf'ul, Zamami
- **Tashrif Lughowi** (Personalization) → Dhomir (subject pronoun)

---

## 3. Wazan Database Options Assessment

### Option A: `@arabiyya/sarf` (NPM package) ⭐ RECOMMENDED

| Aspect | Details |
|--------|---------|
| **Language** | TypeScript/JavaScript (native NPM) |
| **Version** | 6.1.0 |
| **Description** | Library of Arabic morphology patterns for verbs and derived nouns |
| **Structure** | Organized by verb type (sahih, ajwaf, naaqis) and chapter (nasara, daraba) |
| **Key Features** | `sarf` data object, `sarfHelpers.replaceRoots` for injecting roots into patterns |
| **Pros** | Native JS, no dependencies, well-structured JSON patterns, actively maintained |
| **Cons** | Primarily a *generator* not an *analyzer* - meaning it contains patterns but not a reverse-lookup analyzer |

**Verdict:** Best foundation for building the Wazan engine. We can use its pattern data to build a matching/identification algorithm.

### Option B: `arramooz` (SQLite database)

| Aspect | Details |
|--------|---------|
| **Language** | SQLite/CSV data |
| **Description** | Comprehensive Arabic morphological database with roots, patterns, and conjugations |
| **Structure** | Relational tables: `verbs`, `nouns`, with `wazn` column |
| **Pros** | Very comprehensive, covers nouns and verbs, can be queried via SQL |
| **Cons** | Requires importing SQLite into Node.js, no built-in JS API, not Rumus-specific |

**Verdict:** Valuable as a supplementary data source for Indonesian meanings and additional root coverage.

### Option C: `arabic-utils` (NPM package)

| Aspect | Details |
|--------|---------|
| **Version** | 6.0.1 |
| **Description** | Utilities for Arabic string handling (diacritics, normalization, token search) |
| **Key Functions** | `removeDiacritics`, `removeTatweel`, `normalizeAlef` |
| **Verdict** | Essential utility for text preprocessing in any Arabic NLP pipeline |

### Option D: `qutuf` / `sarf` (Java/Python)

| Aspect | Details |
|--------|---------|
| **Language** | Python (qutuf), Java (sarf) |
| **Status** | Academic projects, not directly usable from Node.js |
| **Verdict** | Would require API bridges. Not recommended for a pure Node.js app. |

### Option E: `quran-morphology` (Data)

| Aspect | Details |
|--------|---------|
| **Content** | Annotated Quranic morphological dataset |
| **Verdict** | Useful as reference data and testing corpus, not as core engine |

---

## 4. Recommended Architecture

### High-Level Design

```
┌─────────────────────────────────────────────────────────┐
│                    Stage 1 App                          │
├─────────────────────────────────────────────────────────┤
│  Frontend (Vue + TypeScript as per PRD)                 │
│  ┌──────────────────────────────────────────────────┐   │
│  │  1. Text Input (paste Arabic sentence)           │   │
│  │  2. Tokenization Display                         │   │
│  │  3. Wazan Breakdown Table                        │   │
│  │     Token | Root | Wazan | Type | Dhomir | Meaning│   │
│  └──────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────┤
│  Backend / Core Engine (Node.js/TypeScript)             │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Pipeline:                                       │   │
│  │  Input → Normalize → Tokenize →                  │   │
│  │  → Morphological Analysis (Wazan Detection)      │   │
│  │  → Root Extraction → Meaning Lookup              │   │
│  │  → Output JSON                                   │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### Stage 1 Pipeline (Detailed)

1. **Input & Normalization** (`arabic-utils`)
   - Remove diacritics (tashkeel) for pattern matching
   - Normalize Alef variants (أ, إ, آ → ا)
   - Remove tatweel (kashida)

2. **Tokenization**
   - Split by whitespace
   - Handle prefixes (wa-, fa-, bi-, li-) and suffixes
   - Output: Array of tokens

3. **Wazan Detection Engine** (Core Logic)
   - For each token, compare against known patterns from `@arabiyya/sarf`
   - Apply Rumus 3-6 matching algorithm:
     - Strip common prefixes/suffixes
     - Compare remaining skeleton against pattern templates
     - Match using consonant skeleton (ignoring short vowels)
   - Identify: Rumus category, functional type, dhomir

4. **Root Extraction**
   - From identified Wazan, strip augmentation letters to get base root
   - Validate root is a valid 3-letter (or 4-letter) root

5. **Indonesian Meaning**
   - Look up root + Wazan combination
   - Apply Wazan-specific meaning modification rules

### Technology Stack Recommendation

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Backend Runtime** | Node.js 20+ | As per PRD requirement |
| **Language** | TypeScript | Type safety for complex data structures |
| **Wazan Data** | `@arabiyya/sarf` (v6.1.0) | Native JS pattern database |
| **Text Utils** | `arabic-utils` (v6.0.1) | Normalization, diacritic removal |
| **Frontend** | Vue 3 + TypeScript | As per PRD specification |
| **Build Tool** | Vite | Fast dev experience for Vue |
| **State Management** | Pinia | Vue 3 recommended state management |
| **Styling** | Tailwind CSS | Rapid UI development |
| **RTL Support** | Built-in CSS + Vue i18n | Arabic RTL requirement |

---

## 5. Wazan Detection Algorithm Strategy

### Pattern Matching Approach

Since `@arabiyya/sarf` provides conjugation data organized by chapter (e.g., "nasara", "daraba"), we need to build a **reverse-lookup analyzer**. Here's the approach:

1. **Build a pattern index** from `@arabiyya/sarf` data:
   - Extract all conjugated forms from each chapter
   - For each form, record: chapter, wazan pattern, root type, tense, dhomir
   - Store as a lookup hash map keyed by consonant skeleton

2. **Matching algorithm**:
   ```
   For each token T:
     1. Normalize T (remove diacritics, normalize alef)
     2. Extract consonant skeleton S from T
     3. Look up S in pattern index
     4. If match found → return Wazan + metadata
     5. If no match → try stripping known prefixes (wa, fa, bi, li)
     6. Try stripping known suffixes (subject pronouns)
     7. Re-match against pattern index
     8. If still no match → mark as "unknown" for future enhancement
   ```

3. **Rumus Classification**:
   - Map each `@arabiyya/sarf` chapter to its Rumus category
   - Example: "istaf'ala" chapters → Rumus 6
   - Example: "tafa''ala" chapters → Rumus 5A

### Meaning Derivation Strategy

Build a **root-meaning dictionary** (initially as JSON):

```json
{
  "نصر": {
    "root": "نصر",
    "meaning_base": "menolong",
    "wazan_modifiers": {
      "4A": "menjadi ...kan (mentasydidkan)",
      "4B": "saling ...",
      "4C": "membuat ...",
      "5A": "melakukan ... untuk diri sendiri",
      "6": "meminta / menganggap ..."
    }
  }
}
```

---

## 6. Stage 1 Data Flow Example

**Input:** `يستغفر الله`

**Pipeline Output:**

| Token | Root | Wazan | Rumus | Type | Dhomir | Meaning |
|-------|------|-------|-------|------|--------|---------|
| يستغفر | غفر | Istaf'ala | 6 | Fi'il Mudhore' | Huwa (Dia Lk) | Dia sedang memohon ampun |
| الله | الله | - | - | Isim 'Alam | - | Allah |

---

## 7. Implementation Plan (Stage 1)

### Phase 1: Project Setup (Day 1-2)
- [ ] Initialize monorepo (or simple project structure)
- [ ] Set up Node.js + TypeScript project
- [ ] Install dependencies: `@arabiyya/sarf`, `arabic-utils`
- [ ] Set up Vue 3 + Vite frontend scaffold
- [ ] Configure RTL support and Arabic font

### Phase 2: Core Engine (Day 3-5)
- [ ] Build text normalizer (wrap `arabic-utils`)
- [ ] Build tokenizer
- [ ] Analyze `@arabiyya/sarf` data structure and extract pattern index
- [ ] Build Wazan detection engine:
  - Pattern index builder
  - Token-to-pattern matcher
  - Rumus classifier
  - Root extractor
- [ ] Build basic meaning dictionary (JSON)
- [ ] Create engine API (Node.js function)

### Phase 3: Frontend (Day 6-7)
- [ ] Build paste input area (RTL textarea for Arabic)
- [ ] Build results table:
  - Columns: Token | Root | Wazan Rumus | Type | Dhomir | Arti (Meaning)
  - Color-coded by Rumus category
- [ ] Add loading states and error handling
- [ ] Add sample sentences for quick testing

### Phase 4: Integration & Polish (Day 8-9)
- [ ] Connect frontend to engine
- [ ] Add proper Arabic typography
- [ ] Handle edge cases (proper nouns, particles, prepositions)
- [ ] Add test coverage for core engine
- [ ] Performance optimization

---

## 8. Key Design Decisions

### Decision 1: Pure JS Engine vs Python Bridge
**Chosen: Pure JS/TS Engine using `@arabiyya/sarf`**

Rationale: `@arabiyya/sarf` provides sufficient pattern data to build a functional Wazan detector. A Python bridge would add complexity, latency, and deployment overhead that isn't justified at Stage 1.

### Decision 2: Pattern Data Storage
**Chosen: Build runtime index from `@arabiyya/sarf` on startup**

The library's data is already well-structured JSON. We can pre-process it into optimized lookup structures (Map/Dictionary keyed by consonant skeleton) at application startup.

### Decision 3: Meaning Dictionary Approach
**Chosen: JSON-based root dictionary with Wazan modifiers**

Start small with a curated set of common roots (~100-200) and their Indonesian meanings. This can be expanded over time or replaced with a proper database.

### Decision 4: Frontend Framework
**Chosen: Vue 3 (per PRD) with Vite**

Vue 3 offers excellent RTL support, reactive data binding ideal for real-time analysis display, and aligns with the PRD's architectural direction.

---

## 9. Risks and Mitigations

| Risk | Impact | Mitigation |
|------|--------|------------|
| `@arabiyya/sarf` patterns don't cover all verb types | Gaps in Wazan detection | Supplement with regex-based pattern matching; add manual patterns for uncovered forms |
| Arabic root extraction accuracy < 100% | Incorrect breakdowns | Use conservative matching with confidence scores; mark low-confidence results |
| Indonesian meaning dictionary is too small | Limited usefulness | Focus on high-frequency Quranic roots first; design for easy expansion |
| PDF book.pdf has Rumus data we need to extract manually | Slow to build reference data | Use OCR to extract key tables; cross-reference with known linguistic knowledge |

---

## 10. Conclusion

The recommended approach for Stage 1 is a **pure Node.js/TypeScript application** using:
- **`@arabiyya/sarf`** as the Wazan pattern database foundation
- **`arabic-utils`** for text normalization
- A **custom-built Wazan detection engine** that reverse-looks up patterns
- **Vue 3 + Vite** frontend for the user interface

This approach provides the fastest path to a working prototype while maintaining alignment with the long-term PRD vision. The core engine is designed to be modular, allowing future replacement of components (e.g., swapping the JSON meaning dictionary for a proper database, or adding a Python-based analyzer later).

**Next step:** Begin Phase 1 - Project Setup. This involves initializing the project structure and installing dependencies.
