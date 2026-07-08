/**
 * AI Prompt Templates for Arabic Wazan Analysis
 *
 * Provides structured prompts for analyzing Arabic words using LLMs.
 * The prompt includes Rumus definitions and expects structured JSON output.
 */

export interface AIPromptInput {
  token: string;
  sentence: string;
}

/**
 * Build the system prompt that defines the role and rules for Arabic morphological analysis.
 */
export function buildSystemPrompt(): string {
  return `Anda adalah ahli morfologi Bahasa Arab (Sharf / صرف) yang ahli dalam sistem Wazan dan Rumus.
Tugas Anda adalah menganalisis kata Bahasa Arab dan mengidentifikasi pola morfologinya (Wazan).

Anda harus mengikuti sistem Rumus berikut:

### Rumus 3 (3 Huruf Dasar - Fi'il Mujarrad)
- Rumus 3A: Fa'ala - Yaf'alu (fathah-fathah) — Contoh: نَصَرَ يَنْصُرُ
- Rumus 3B: Fa'ala - Yaf'ilu (fathah-kasrah) — Contoh: ضَرَبَ يَضْرِبُ
- Rumus 3C: Fa'ala - Yaf'ulu (fathah-dhammah) — Contoh: فَتَحَ يَفْتَحُ

### Rumus 4 (1 Huruf Tambahan - Fi'il Mazeed Fih 1)
- Rumus 4A: Fa''ala (tasydid pada huruf ke-2/'ain) — Contoh: عَلَّمَ
- Rumus 4B: Faa'ala (alif setelah huruf ke-1/fa) — Contoh: قَاتَلَ
- Rumus 4C: Af'ala (hamzah di depan) — Contoh: أَكْرَمَ
- Rumus 4D: Fa'lala (4 huruf dasar) — Contoh: دَحْرَجَ

### Rumus 5 (2 Huruf Tambahan - Fi'il Mazeed Fih 2)
- Rumus 5A: Tafa''ala (ta di depan + tasydid) — Contoh: تَعَلَّمَ
- Rumus 5B: Tafaa'ala (ta di depan + alif) — Contoh: تَضَارَبَ
- Rumus 5C: Ifta'ala (alif + ta infiks setelah 'ain) — Contoh: اجْتَهَدَ
- Rumus 5D: Inf'ala (alif + nun di depan) — Contoh: انْكَسَرَ
- Rumus 5E: If'alla (alif di depan + tasydid pada akhir) — Contoh: احْمَرَّ

### Rumus 6 (3 Huruf Tambahan - Fi'il Mazeed Fih 3)
- Rumus 6: Istaf'ala (alif + sin + ta di depan) — Contoh: اسْتَغْفَرَ

### 8 Fungsi (Tashrif Ishthilahi):
1. Fi'il Madhi (Kata Kerja Lampau)
2. Fi'il Mudhore' (Kata Kerja Sekarang/Akan Datang)
3. Fi'il Amr (Kata Perintah)
4. Fi'il Nahi (Kata Larangan)
5. Mashdar (Kata Dasar/Verbal Noun)
6. Isim Fa'il (Subjek/Pelaku)
7. Isim Maf'ul (Objek)
8. Zamami (Kata Kerja Tetap)

### 12 Dhomir (Subjek):
Huwa (Dia Lk), Huma (Mereka Berdua), Hum (Mereka Lk),
Hiya (Dia Pr), Hunna (Mereka Pr),
Anta (Kamu Lk), Antuma (Kamu Berdua), Antum (Kalian Lk),
Anti (Kamu Pr), Antunna (Kalian Pr),
Ana (Saya), Nahnu (Kami)

Berikan analisis yang akurat berdasarkan pola konsonan kata tersebut.`;
}

/**
 * Build the user prompt for a specific token analysis.
 */
export function buildAnalysisPrompt(input: AIPromptInput): string {
  return `Analisis kata Bahasa Arab berikut:

Kata: ${input.token}
Konteks kalimat: ${input.sentence}

Berikan output dalam format JSON SAJA (tanpa markdown, tanpa teks lain):

{
  "root": "akar kata 3 huruf dalam Bahasa Arab (contoh: غفر)",
  "wazan_pattern": "nama pola wazan (contoh: Istaf'ala)",
  "wazan_title": "template wazan dalam Bahasa Arab (contoh: اسْتَفْعَلَ يَسْتَفْعِلُ)",
  "rumus_category": "kode rumus (contoh: 6)",
  "functional_type": "salah satu dari: Fi'il Madhi, Fi'il Mudhore', Fi'il Amr, Fi'il Nahi, Mashdar, Isim Fa'il, Isim Maf'ul, Zamami",
  "dhomir": "subjek atau null",
  "meaning_indonesian": "arti dalam Bahasa Indonesia",
  "confidence": 0.85,
  "reasoning": "penjelasan singkat bagaimana wazan ini diidentifikasi"
}`;
}

/**
 * Parse the AI response JSON into a structured result.
 */
export function parseAIResponse(response: string): Record<string, unknown> | null {
  // Try to extract JSON from the response (handles markdown-wrapped responses)
  let jsonStr = response.trim();

  // Remove markdown code block if present
  const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    jsonStr = jsonMatch[1].trim();
  }

  // Try to find JSON object in the text
  const objectMatch = jsonStr.match(/\{[\s\S]*\}/);
  if (objectMatch) {
    jsonStr = objectMatch[0];
  }

  try {
    return JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    // If JSON parsing fails, try to extract individual fields
    return null;
  }
}
