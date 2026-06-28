# 10-KNOWLEDGE-BASE.md

# Knowledge Base Design

## Domains
- Nahwu
- Sharaf
- Balaghah (future)
- Lexicon
- Corpus

## Core Entities
- Rule
- Chapter
- Book
- Example
- Author
- Wazan
- Root
- Amil
- Ma'mul

## Recommended Sources
- Al-Ajurrumiyah
- Alfiyah Ibn Malik
- Qatr an-Nada
- Mughni al-Labib
- Quranic Arabic Corpus

## Knowledge Graph

Book
 -> Chapter
   -> Rule
      -> Example
      -> Exception
      -> Related Rule

## Metadata

Each rule stores:
- Arabic text
- Translation
- Explanation
- Preconditions
- Exceptions
- Examples
- References
- Tags

## Retrieval Strategy
1. Detect grammar topic
2. Retrieve matching rules
3. Rank by confidence
4. Supply evidence to LLM
5. Generate explanation with citations
