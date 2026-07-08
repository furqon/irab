# Stage 1 Sprint Plan: Arabic-to-Indonesian Wazan Analyzer

## Overview

Stage 1 builds a **paste-sentence → Wazan breakdown** application. User inputs an Arabic sentence, the system tokenizes and analyzes each word to identify **Wazan (morphological pattern)**, **root (Akar Kata)**, **Rumus category**, **functional type**, **Dhomir (subject)**, and **Indonesian meaning**.

When a word's Wazan is **not found** in the database, an **AI fallback** analyzes and suggests the pattern, with a feedback loop to grow the database over time.

---

## Sprint Breakdown

---

## Sprint 0: Project Foundation (Preparation)

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **0.1** | Initialize project structure | Create Node.js + TypeScript project with Vue 3 + Vite frontend scaffold, lite and compact | `npm run dev` starts the app; TypeScript compiles without errors |
| **0.2** | Install core dependencies | `@arabiyya/sarf` (Wazan data), `arabic-utils` (text utilities) | Both packages import successfully in TypeScript |
| **0.3** | Configure RTL + Arabic font | Set up CSS RTL direction, load an Arabic-friendly font (e.g., Amiri, Noto Naskh Arabic) | Arabic text renders correctly in the browser |
| **0.4** | Set up linting & formatting | ESLint + Prettier config for consistent code | `npm run lint` passes |
| **0.5** | Create directory structure | `src/engine/`, `src/frontend/`, `src/data/`, `src/ai/`, `tests/` | Clear separation of concerns |

**Estimated effort:** 2 days

---

## Sprint 1: Core Wazan Engine (Database-Driven)

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **1.1** | Build text normalizer | Wrap `arabic-utils` to: remove diacritics (tashkeel), normalize Alef variants (أ, إ, آ → ا), remove tatweel (kashida), normalize Ta Marbuta (ة → ه) | `normalize("يَسْتَغْفِرُ")` → `يستغفر` |
| **1.2** | Build tokenizer | Split Arabic sentence into tokens. Handle common prefixes (wa-, fa-, bi-, li-, sa-, ta-, ya-, na-). Handle common suffixes (subject pronouns). Return array of token objects with original and stripped forms | `tokenize("يستغفر الله")` → `[{original: "يستغفر", stripped: "يستغفر"}, {original: "الله", stripped: "الله"}]` |
| **1.3** | Explore & index `@arabiyya/sarf` data | Analyze the library's structure. Extract all conjugated verb forms (madhi, mudhore', amr) organized by chapter (nasara, daraba, etc.). Build a **Pattern Index** — a Map keyed by consonant skeleton → {chapter, root, wazan, tense, dhomir} | Pattern Index contains all chapters from `@arabiyya/sarf` (~50+ verb chapters) |
| **1.4** | Map chapters to Rumus categories | Create a mapping table: each `@arabiyya/sarf` chapter → Rumus 3-6 category + subcategory (e.g., `istaF`ala pattern → Rumus 6) | All major chapters mapped to Rumus 3A-6 |
| **1.5** | Build Wazan detector (DB-first) | For each token: (1) normalize, (2) extract consonant skeleton, (3) look up in Pattern Index, (4) if match, return Wazan + metadata. Include prefix/suffix stripping for better matching | `detectWazan("يستغفر")` → `{rumus: "6", wazan: "Istaf'ala", root: "غفر", type: "Fi'il Mudhore'", dhomir: "Huwa"}` |
| **1.6** | Build root extractor | Given identified Wazan, strip augmentation letters to extract the 3-letter root (Fa-'Ain-Lam). For Rumus 4-6, apply reverse-augmentation rules | `extractRoot("يستغفر", "Istaf'ala")` → `غفر` |
| **1.7** | Build meaning dictionary (JSON) | Create initial JSON dictionary of ~100-200 common Quranic roots with Indonesian meanings. Include Wazan-specific meaning modifiers for each Rumus type | Dictionary covers roots from the first 10 sample sentences |
| **1.8** | Create engine API | Single function: `analyzeSentence(text: string) → AnalysisResult[]`. Returns array of token analyses with all fields. Export as Node.js module | Engine correctly analyzes 10 test sentences from book.pdf |

**Estimated effort:** 5 days

---

## Sprint 2: AI Fallback for Unknown Wazan

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **2.1** | Design AI fallback architecture | Define when AI is triggered: (1) token NOT found in Pattern Index after stripping, (2) confidence score < 0.5. Design prompt template for AI analysis | Architecture document approved |
| **2.2** | Create main AI analysis prompt | Design a structured prompt that asks the AI to analyze an Arabic word and return: possible root (3 letters), Rumus category, Wazan pattern, functional type (Fi'il Madhi/etc.), dhomir, Indonesian meaning. Include examples from the Rumus system in the prompt | Prompt template handles all Rumus 3-6 patterns correctly |
| **2.3** | Implement AI fallback service | Create `src/ai/ai-fallback.ts` that handles the AI call. Use a provider-agnostic interface (can swap between OpenAI, Anthropic, local LLM, etc.). Include: (1) retry logic, (2) response parsing (extract structured JSON from AI output), (3) confidence scoring | AI fallback returns structured JSON matching the same schema as DB-driven analysis |
| **2.4** | Build confidence scoring | Create a confidence scoring system: DB match = 1.0 (highest), AI match = 0.7-0.9 (depending on AI confidence), partial match = 0.3-0.6, no match = 0.0. Display confidence to user | Confidence score displayed alongside each token analysis |
| **2.5** | Implement database update suggestion | When AI provides a high-confidence analysis for a previously unknown word, generate a structured record that can be reviewed and added to the Pattern Index. Store in a `pending_review.json` list | Unknown words analyzed by AI are saved to pending suggestions file |
| **2.6** | Build batch AI analysis mode | For efficiency, batch multiple unknown tokens into a single AI request. Send up to 5 unknown tokens at once for analysis | Batch mode works; handles edge cases like 0 unknown tokens |
| **2.7** | Add rate limiting & caching | Cache AI analysis results (by consonant skeleton) to avoid re-querying. Implement rate limiting to stay within API limits | Cache hit avoids re-analysis; rate limits respected |
| **2.8** | Handle AI failure gracefully | If AI is unavailable (no API key, network error, rate limited), fall back to: (1) best-guess root extraction using heuristics, (2) display "unknown" with available partial data. Never crash | App works without AI — just shows less data |

**Estimated effort:** 4 days

---

## Sprint 3: Frontend UI

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **3.1** | Build Arabic text input | RTL textarea with paste support. Large enough for a sentence. Placeholder text in Arabic. "Analyze" button | User can type/paste Arabic and submit |
| **3.2** | Build results table | Table with columns: Token | Root | Wazan | Rumus | Type | Dhomir | Meaning | Confidence. Color-coded by Rumus category (e.g., Rumus 3 = blue, 4 = green, 5 = orange, 6 = purple). Unknown = gray | Table renders correctly with sample data |
| **3.3** | Add confidence indicators | Show confidence as colored badge: high (green) = DB match, medium (yellow) = AI match, low (red) = heuristic/guess. Tooltip explains the source | Confidence visual is intuitive |
| **3.4** | Add loading & streaming states | While AI analysis is in progress, show skeleton loading for pending tokens. Show real-time updates as each token is analyzed | Loading state is smooth and informative |
| **3.5** | Add sample sentences | Quick-select buttons below the input for 5-10 sample Arabic sentences from the book. One-click analysis | Clicking a sample loads and analyzes it |
| **3.6** | Add word detail view | Click on a token row to expand/collapse a detail panel showing: full conjugation table for that root+Wazan, breakdown of how the analysis was derived (which prefixes were stripped, which pattern matched, etc.) | Detail view is informative |
| **3.7** | Design and add page header/description | Brief explanation of the tool in Indonesian: "Tempel kalimat Bahasa Arab untuk melihat analisis Wazan (pola morfologi) kata per kata" | Header is clean and helpful |
| **3.8** | Add error handling UI | If analysis fails for any token, show a clear error message in Indonesian. Don't block the entire analysis — show partial results | Errors are graceful and non-blocking |

**Estimated effort:** 4 days

---

## Sprint 4: Human-in-the-Loop & Database Growth

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **4.1** | Build review interface | Sidebar or modal showing "Pending Wazan Suggestions" — words analyzed by AI that are not yet in the database. Each entry shows: token, AI-suggested analysis, confidence, and [Approve] / [Reject] / [Edit] buttons | Review interface is functional |
| **4.2** | Implement approval workflow | When user clicks [Approve], the new Wazan record is added to the local Pattern Index (saved to `data/approved_wazan.json`). Index is reloaded without restarting the app | Approved entries appear in subsequent analyses |
| **4.3** | Add manual Wazan entry form | Allow expert users to manually add/define a new Wazan pattern: root letters, pattern (Fa-'Ain-Lam structure), Rumus category, chapter name. This seeds the database for rare patterns | Manual entry form validates and stores new patterns |
| **4.4** | Build export mechanism | Export approved custom Wazan data as JSON (for sharing, backing up, or merging with main database) | Export produces valid JSON |
| **4.5** | Add statistics dashboard | Show: total known patterns, total unknown words encountered, total AI analyses performed, number of user-approved patterns | Dashboard is informative |
| **4.6** | Create test suite for engine | Unit tests for: normalizer, tokenizer, Wazan detector (known words), AI fallback (mocked), confidence scorer, root extractor. Aim for >80% coverage on core engine | Tests pass; coverage reported |

**Estimated effort:** 3 days

---

## Sprint 5: Polish & Integration

| Task ID | Task | Description | Acceptance Criteria |
|---------|------|-------------|---------------------|
| **5.1** | End-to-end testing | Test full pipeline: paste sentence → tokenize → analyze (DB + AI) → display results. Use 20+ test sentences from book.pdf | All test sentences produce sensible results |
| **5.2** | Performance optimization | Optimize Pattern Index loading (lazy load, index size). Add debouncing for AI calls. Ensure instant response for DB-matched tokens | DB analysis < 100ms; AI analysis with caching < 500ms |
| **5.3** | Edge case handling | Handle: proper nouns, non-Arabic words, punctuation, numbers, empty input, very long sentences (>50 words), special Quranic orthography | All edge cases handled gracefully |
| **5.4** | Add Arabic keyboard hints | Show on-screen hint for common Arabic keyboard layouts (especially helpful if user doesn't have Arabic keyboard configured) | Helpful for non-Arabic typists |
| **5.5** | Responsive design | Ensure the app works on: desktop (full table), tablet (scrollable table), mobile (simplified card view) | UI is usable on all screen sizes |
| **5.6** | Add export functionality | Export analysis as: PDF report, CSV, or plain text table. Useful for students to save their analysis | Export produces readable output |
| **5.7** | Add dark mode | Toggle between light and dark themes. Both themes tested for readability | Dark mode toggle works; both themes are readable |

**Estimated effort:** 3 days

---

## AI Recommendation Architecture Details

### When AI is Triggered

```
Analyze Token
    │
    ├─ Normalize & Strip prefixes/suffixes
    │
    ├─ Look up in Pattern Index (DB)
    │   │
    │   ├─ ✓ Found → Return DB result (confidence = 1.0)
    │   │
    │   └─ ✗ Not Found
    │         │
    │         ├─ Try partial match (relaxed consonant matching)
    │         │   ├─ ✓ Found → Return partial match (confidence = 0.6-0.9)
    │         │   └─ ✗ Not Found → Go to AI
    │         │
    │         └─ AI Analysis (confidence = 0.7-0.9)
    │               │
    │               ├─ Suggest Wazan, Root, Rumus, Type, Dhomir, Meaning
    │               ├─ Save to pending_review.json
    │               │
    │               └─ Return AI result + "pending review" flag
    │
    └─ Return Analysis Result
```

### AI Prompt Template (for Unknown Wazan)

```
Anda adalah ahli morfologi Bahasa Arab (Sharf).
Analisis kata Bahasa Arab berikut dan berikan output dalam format JSON.

### Aturan Rumus:
- Rumus 3A: Fa'ala - Yaf'alu (3 huruf dasar, fathah)
- Rumus 3B: Fa'ala - Yaf'ilu (3 huruf dasar, kasrah)
- Rumus 3C: Fa'ala - Yaf'ulu (3 huruf dasar, dhammah)
- Rumus 4A: Fa''ala (tasydid pada 'ain)
- Rumus 4B: Faa'ala (alif setelah fa)
- Rumus 4C: Af'ala (hamzah tambahan di depan)
- Rumus 4D: Fa'lala (4 huruf dasar)
- Rumus 5A: Tafa''ala (ta di depan + tasydid)
- Rumus 5B: Tafaa'ala (ta di depan + alif)
- Rumus 5C: Ifta'ala (alif di depan + ta setelah 'ain)
- Rumus 5D: Inf'ala (alif + nun di depan)
- Rumus 5E: If'alla (alif di depan + tasydid pada lam)
- Rumus 6: Istaf'ala (alif + sin + ta di depan)

### Input
Kata: {token}
Konteks kalimat: {sentence}

### Output (JSON)
{
  "root": "akar kata 3 huruf (contoh: غفر)",
  "wazan_pattern": "nama wazan (contoh: Istaf'ala)",
  "rumus_category": "nomor rumus (contoh: 6)",
  "rumus_subcategory": "subkategori (contoh: 6A)",
  "functional_type": "Fi'il Madhi / Fi'il Mudhore' / Fi'il Amr / Mashdar / Isim Fa'il / Isim Maf'ul",
  "dhomir": "subjek (Huwa, Huma, Hum, Hiya, etc.)",
  "meaning_indonesian": "arti dalam Bahasa Indonesia",
  "confidence": 0.85,
  "reasoning": "penjelasan singkat bagaimana wazan ini diidentifikasi"
}
```

### Database Growth Loop

```
User pastes sentence
    │
    ├─ Engine analyzes
    │   ├─ Known words → Display immediately
    │   └─ Unknown words → AI analyzes → Display with "pending" tag
    │
    └─ User reviews pending analyses
        ├─ Approve → Added to local pattern database
        ├─ Edit → Corrected, then added to database
        └─ Reject → Discarded (optionally send to error log)
```

Over time, the local database grows through usage, reducing reliance on AI calls.

---

## Configuration & Environment

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `AI_PROVIDER` | AI provider to use (`openai`, `anthropic`, `ollama`, `none`) | No | `none` |
| `OPENAI_API_KEY` | OpenAI API key | If AI_PROVIDER=openai | - |
| `ANTHROPIC_API_KEY` | Anthropic API key | If AI_PROVIDER=anthropic | - |
| `AI_MODEL` | Model name (e.g., `gpt-4o-mini`, `claude-3-haiku`) | No | `gpt-4o-mini` |
| `AI_RATE_LIMIT_RPM` | Max AI requests per minute | No | `10` |
| `AI_BATCH_SIZE` | Max tokens per batch analysis | No | `5` |
| `PATTERN_INDEX_PATH` | Path to pattern index data | No | `data/patterns.json` |
| `MEANING_DICT_PATH` | Path to meaning dictionary | No | `data/meanings.json` |
| `PENDING_REVIEW_PATH` | Path to pending AI suggestions | No | `data/pending_review.json` |

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Runtime** | Node.js 20+ | Backend execution |
| **Language** | TypeScript | Type safety |
| **Wazan Data** | `@arabiyya/sarf` (v6.1.0) | Pattern database |
| **Text Utils** | `arabic-utils` (v6.0.1) | Normalization, diacritics |
| **Frontend** | Vue 3 + Vite | User interface |
| **Styling** | Tailwind CSS | Rapid UI development |
| **RTL** | CSS + Vue directives | Arabic text direction |
| **AI** | OpenAI / Anthropic / Ollama | Unknown Wazan analysis |
| **Caching** | In-memory Map | AI result caching |

---

## Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| AI gives incorrect Wazan analysis | Medium | Medium | Show confidence scores; require human approval before adding to DB |
| AI API is unavailable/costly | Medium | High | Default to `AI_PROVIDER=none`; app works without AI, just shows less data |
| `@arabiyya/sarf` coverage gaps | Low | Medium | AI fallback fills gaps; manual entry form for rare patterns |
| Arabic tokenization is complex | Medium | Low | Start with simple whitespace split; add prefix/suffix stripping iteratively |
| User enters non-standard Arabic | Medium | Low | Normalizer handles common variations; unknown words go to AI |

---

## Success Criteria for Stage 1

1. User can paste an Arabic sentence and see per-word analysis within 2 seconds
2. Common words (80%+ of Quranic vocabulary) are identified from the database without AI
3. Unknown words are analyzed by AI fallback with reasonable accuracy
4. User can review, approve, and grow the local pattern database
5. The app works fully offline for DB-known words (AI is optional)
6. Tested with 20+ Arabic sentences from the source book.pdf
