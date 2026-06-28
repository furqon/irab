# 05-AI-ARCHITECTURE.md

# AI Architecture

## Objectives
Build a hybrid Arabic Grammar Engine combining deterministic grammar with AI explanations.

## Components
1. UI (Vue + TypeScript)
2. API (FastAPI)
3. Rule Engine
4. Morphology Layer
   - CAMeL Tools
   - Qalsadi
   - PyArabic
5. Knowledge Base
   - Nahwu
   - Sharaf
   - Wazan
   - Amil
6. Vector Store
7. LLM (OpenAI / Local)
8. RAG Orchestrator

## Processing Flow
Input
→ Normalize
→ Tokenize
→ Morphological Analysis
→ POS Disambiguation
→ Rule Engine
→ Dependency Graph
→ I'rab
→ Retrieve Supporting References
→ LLM Explanation

## RAG Sources
- Ajurumiyah
- Alfiyah Ibn Malik
- Qatr an-Nada
- Mughni al-Labib
- Quranic Arabic Corpus

## AI Principles
- Never bypass rule engine.
- AI explains decisions; rules determine grammar.
- Every explanation should include supporting references.
