# 09-ENGINE-DESIGN.md

# Arabic Grammar Engine Design

## Design Principles
- Rule-first architecture
- AI assists, never overrides
- Explainable decisions
- Modular plugins
- Deterministic evaluation

## Pipeline

1. Input
2. Unicode normalization
3. Tokenization
4. Morphological analysis
5. POS disambiguation
6. Candidate dependency graph
7. Rule evaluation
8. Conflict resolution
9. I'rab generation
10. Evidence collection
11. AI explanation
12. Export

## Rule Priority

Level 1
- Explicit governing particles (إن، لن، لم، كان...)

Level 2
- Verbal sentence rules

Level 3
- Nominal sentence rules

Level 4
- Idhafah

Level 5
- Adjective agreement

Level 6
- Default heuristics

## Plugin Interfaces
- MorphologyProvider
- RuleProvider
- CorpusProvider
- ExplanationProvider
- SearchProvider

## Outputs
- Morphology
- Dependency tree
- I'rab
- Confidence
- Applied rules
- References
