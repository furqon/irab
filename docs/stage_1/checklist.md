# 📋 Stage 1 — Checklist Proyek IRAB

**IRAB** (تحليل الصرف العربي) — Analisis Morfologi Bahasa Arab ke Bahasa Indonesia

---

## ✅ Sprint 0 — Foundation (COMPLETE)

### Project Scaffold
- [x] Initialize Vite + Vue 3 + TypeScript project
- [x] Configure Tailwind CSS + PostCSS
- [x] Configure ESLint (flat config) + Prettier
- [x] Configure Path aliases (`@/` → `src/`)
- [x] TypeScript strict mode enabled
- [x] Production build pipeline (`vite build`)
- [x] Typecheck pipeline (`vue-tsc --noEmit`)

### Dependencies Installed
| Package | Purpose |
|---------|---------|
| `@arabiyya/sarf` v6.1.0 | Arabic conjugation data (60+ chapters) |
| `arabic-utils` v6.0.1 | Arabic text normalization utilities |
| `openai` v6.45.0 | AI fallback provider (OpenAI) |
| `@anthropic-ai/sdk` v0.110.0 | AI fallback provider (Anthropic) |
| `vue` v3.5.0 | Frontend framework |
| `vitest` v2.1.0 | Unit testing (Sprint 4) |

### Issues Fixed
- [x] ESM `__dirname` fix in `vite.config.ts`
- [x] `tsconfig.node.json` composite/noEmit fix
- [x] CSS `@import` ordering warning fixed
- [x] Unused imports cleaned
- [x] Empty `tests/` directory with `.gitkeep`

---

## ✅ Sprint 1 — Core Engine (COMPLETE)

### Engine Modules

#### 1. Text Normalizer — `src/engine/normalizer.ts`
- [x] `normalize()` — remove diacritics (tashkeel), normalize alef variants, remove tatweel
- [x] `removeDiacritics()` — strip all Arabic diacritical marks
- [x] `normalizeAlef()` — unify alef variants (أ, إ, آ → ا)
- [x] `consonantSkeleton()` — extract pure consonants for pattern matching
- [x] `removePrefixes()` / `removeSuffixes()` — strip common affixes

#### 2. Tokenizer — `src/engine/tokenizer.ts`
- [x] Split Arabic sentence into words
- [x] Detect + strip prefixes (وَ, فَ, بِ, لِ, كَ, سَ, etc.)
- [x] Detect + strip suffixes (هُ, هِم, نَا, كُم, etc.)
- [x] Identify particles (harf) vs content words

#### 3. Pattern Index — `src/engine/pattern-index.ts`
- [x] Build reverse-lookup index from all `@arabiyya/sarf` chapters (60+)
- [x] Index by normalized consonant skeleton
- [x] Store chapter metadata: Wazan title, form ID, tense, dhomir, root
- [x] Coverage: sahih (36), ajwaf (12), naaqis (8), mithaal (4)
- [x] `lookupInIndex()` — exact match lookup
- [x] `clearIndexCache()` — reset cached index

#### 4. Rumus Mapper — `src/engine/rumus-mapper.ts`
- [x] Map form IDs (1a-10) to Rumus categories (3A-6)
- [x] Wazan title → Rumus detection via string matching
- [x] Extra letter count per Rumus
- [x] Indonesian names (`getRumusIndonesian`)
- [x] Color codes for UI (`getRumusColor`)

#### 5. Wazan Detector — `src/engine/wazan-detector.ts`
- [x] DB-first lookup in Pattern Index
- [x] Heuristic fallback for unknown tokens
- [x] `detectRumusFromToken()` — prefix-based Rumus guessing
- [x] `guessWazanFromToken()` — Wazan template by Rumus
- [x] `guessTypeFromToken()` — Functional type (Madhi, Mudhori', Amr, etc.)
- [x] `guessDhomirFromToken()` — pronoun detection from suffixes
- [x] `createAIBasedAnalysis()` — merge AI results into TokenAnalysis

#### 6. Root Extractor — `src/engine/root-extractor.ts`
- [x] Pattern-alignment based extraction (matching against Wazan template)
- [x] Rumus-based extraction (position-based stripping)
- [x] `guessRoot()` — heuristic guess for unknown words
- [x] `isValidRoot()` — validation (3-4 letters)

#### 7. Meaning Dictionary — `src/data/meanings.json`
- [x] ~100 common Arabic roots with Indonesian meanings
- [x] Wazan modifier overrides (e.g., Wazan 4B → reciprocal meaning)

#### 8. Engine API — `src/engine/index.ts`
- [x] `analyzeSentence()` — sync pipeline
- [x] `lookupMeaning()` — root + rumus → Indonesian meaning
- [x] `initializeEngine()` — warm up cache
- [x] Re-export all public types and functions

### Frontend — `src/App.vue`
- [x] RTL textarea with Arabic placeholder
- [x] 8 sample sentence buttons
- [x] Analysis results table (Token, Root, Wazan, Rumus, Jenis, Dhomir, Arti, Keyakinan)
- [x] Color-coded Rumus badges
- [x] Confidence indicators + source badges (Database/AI/Perkiraan)
- [x] Engine stats toggle
- [x] Loading spinner + error handling

---

## ✅ Sprint 2 — AI Fallback (COMPLETE)

### AI Providers
- [x] **OpenAI** — `src/ai/providers/openai.ts` (single + batch analysis)
- [x] **Anthropic** — `src/ai/providers/anthropic.ts` (single analysis, `dangerouslyAllowBrowser`)
- [x] **Ollama** — `src/ai/providers/ollama.ts` (local HTTP, no SDK dependency)

### AI Module — `src/ai/index.ts`
- [x] Provider interface with `configureAI()` / `getConfig()`
- [x] Rate limiting (configurable RPM)
- [x] In-memory cache (keyed by token + provider)
- [x] Batch analysis mode (OpenAI only)
- [x] Pending review storage (100 entries, in-memory)
- [x] `exportPendingReviews()` — JSON export

### Prompt Template — `src/ai/prompt.ts`
- [x] System prompt with Rumus definitions (3A-6)
- [x] Wazan pattern descriptions
- [x] Dhomir table
- [x] JSON output schema
- [x] `parseAIResponse()` — structured result parser

### Integration
- [x] `analyzeSentenceWithAI()` — two-pass pipeline (DB → AI batch → heuristic)
- [x] `createAIBasedAnalysis()` — merge AI into TokenAnalysis
- [x] AI Settings UI in App.vue (checkbox, provider, API key, model)

---

## ✅ Tashrif Modal Feature (COMPLETE)

### Tashrif Lookup — `src/engine/tashrif-lookup.ts`
- [x] `getTashrifByChapterId()` — full 8-form extraction from chapter data
- [x] Fi'il Madhi (past active tense, 13 pronouns)
- [x] Fi'il Mudhori' (present indicative, 13 pronouns)
- [x] Fi'il Amr (command, 5 pronouns)
- [x] Fi'il Nahi (prohibition, derived from Majzum + "لا")
- [x] Mashdar (verbal noun)
- [x] Isim Fa'il (active participle)
- [x] Isim Maf'ul (passive participle)
- [x] Zamani (time/place noun, if available)
- [x] `findKey()` — diacritic-insensitive key matching
- [x] Flexible Arabic property key handling

### Tashrif Modal UI — `src/App.vue`
- [x] Clickable Rumus badge with hover/active animations
- [x] Modal overlay with backdrop blur
- [x] Rumus info section (category, Wazan, description, example root)
- [x] 4 color-coded conjugation tables (TashrifTable render component)
- [x] 4 derived noun sections with Indonesian meaning badges
- [x] `Teleport` to body for proper z-index stacking
- [x] Heuristic token fallback (shows Wazan info without conjugation tables)
- [x] Close on overlay click or X button

---

## 🔄 Known Issues

| Issue | Status | Notes |
|-------|--------|-------|
| Pattern index only matches exact root letters | 🔧 Known limitation | Word "يَسْتَغْفِرُ" (root غ-ف-ر) not in index because index only stores example root (ف-ع-ل). Heuristic fallback now correctly identifies Rumus 6 via prefix detection. |
| Anthropic SDK emits `node:*` warnings in Vite build | ✅ Cosmetic | Expected for browser bundling; does not affect functionality |
| AI settings not persisted (API key lost on refresh) | ⏳ Planned | Security trade-off: in-memory only |
| No CSS for `rumus-badge-*` classes | ❌ Missing | Badges use Tailwind utility classes instead |
| `pending_review.json` removed | ✅ Done | Reviews stored in-memory only |
| No modal close on Escape key | ⏳ Nice-to-have | Keyboard navigation not yet implemented |

---

## 📋 Remaining Sprint Plan

### Sprint 3 — UI Polish & Enhancement
| Task | Status |
|------|--------|
| Responsive layout improvements | ⬜ |
| Dark mode support | ⬜ |
| Rumus badge styles (CSS classes) | ⬜ |
| Keyboard navigation (Escape to close modal) | ⬜ |
| Improved Wazan table display in modal | ⬜ |
| Animate modal transitions | ⬜ |
| Mobile-responsive results table | ⬜ |

### Sprint 4 — Unit Tests
| Task | Status |
|------|--------|
| Vitest config ready | ✅ Done (vitest.config.ts) |
| Normalizer tests | ⬜ |
| Tokenizer tests | ⬜ |
| Pattern index tests | ⬜ |
| Rumus mapper tests | ⬜ |
| Wazan detector tests | ⬜ |
| Root extractor tests | ⬜ |
| Tashrif lookup tests | ⬜ |
| App.vue component tests | ⬜ |

### Sprint 5+ — Advanced Features (Original Sprint Plan)
| Task | Sprint | Status |
|------|--------|--------|
| Knowledge Base (Wazan tables, Amil tables, Nahwu rules) | Sprint 4 (original) | ⬜ |
| Rule Engine (evaluation, conflict resolution) | Sprint 5 | ⬜ |
| I'rab Engine (dependency tree, I'rab generation) | Sprint 6 | ⬜ |
| AI + RAG (prompt orchestration, validation) | Sprint 7 | ⬜ |
| Beta (testing, performance, documentation) | Sprint 8 | ⬜ |
| Backend API (FastAPI/NestJS) | — | ⬜ |
| Authentication | — | ⬜ |
| Database (PostgreSQL) | — | ⬜ |

### Sprint 2 (Original) — Arabic Preprocessing
Already superseded by Sprint 1 & 2 implementation. The original plan mentioned:
- Tokenizer ✅ (done in Sprint 1)
- Unicode normalization ✅ (done in Sprint 1)
- Import Quran corpus ❌ (not started — dependent on backend/database)

---

## 📊 Project Stats
- **TypeScript files**: 12 (engine modules, AI providers, prompts)
- **Vue component**: 1 (App.vue — SPA)
- **Data files**: 1 (meanings.json — ~100 roots)
- **Pattern index**: ~800+ conjugated forms across 60 chapters
- **Build time**: ~1.1s
- **Typecheck**: ✅ Clean (0 errors)
- **Build**: ✅ Clean (0 errors, expected `node:*` warnings from Anthropic SDK)

---

## 🎯 Next Priority Tasks
1. **Sprint 3: UI Polish** — Responsive design, dark mode, animations
2. **Fix missing CSS** — Add `rumus-badge-*` CSS classes
3. **Sprint 4: Tests** — Unit tests for all engine modules
4. **Backend API** — FastAPI/NestJS for server-side analysis
