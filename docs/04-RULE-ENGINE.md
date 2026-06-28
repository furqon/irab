# 04-RULE-ENGINE.md

## Pipeline
1. Normalize text
2. Tokenize
3. Morphological analysis
4. POS disambiguation
5. Detect particles (amil)
6. Build dependency graph
7. Apply ordered grammar rules
8. Resolve conflicts
9. Produce i'rab
10. Generate explanation with references

## Rule Priority
1. Explicit particles (إن، لن، لم، كان...)
2. Verb governance
3. Nominal sentence
4. Genitive constructions
5. Default heuristics

## Output
- I'rab
- Confidence
- Applied rules
- References
