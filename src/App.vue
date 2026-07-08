<script setup lang="ts">
import { ref, computed, onMounted, defineComponent, h } from "vue";
import {
  analyzeSentence, analyzeSentenceWithAI, initializeEngine,
  configureAI, getConfig, getTashrifByChapterId, type AIProvider
} from "@/engine";
import type { SentenceAnalysis, TashrifData } from "@/engine";

/** Inline component for Tashrif conjugation tables */
const TashrifTable = defineComponent({
  name: "TashrifTable",
  props: {
    table: { type: Object as () => { label: string; labelArabic: string; rows: Array<{ pronoun: string; pronounId: string; arabic: string }> }, required: true },
    number: { type: Number, required: true },
  },
  setup(props) {
    const iconMap: Record<number, string> = {
      1: "bg-blue-500",
      2: "bg-green-500",
      3: "bg-amber-500",
      4: "bg-red-500",
    };
    const meaningMap: Record<string, string> = {
      "Fi'il Madhi": "Kata Kerja Lampau",
      "Fi'il Mudhori' (Marfu')": "Kata Kerja Sekarang/Akan Datang (Indikatif)",
      "Fi'il Amr": "Kata Perintah",
      "Fi'il Nahi": "Kata Larangan",
    };
    return () => {
      const color = iconMap[props.number] || "bg-gray-500";
      const indonesian = meaningMap[props.table.label] || "";
      return h("div", { class: "rounded-lg border border-gray-100 bg-white" }, [
        h("div", { class: "flex items-center gap-2 border-b border-gray-50 bg-gray-50/50 px-4 py-2.5" }, [
          h("span", { class: `flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white ${color}` }, [
            String(props.number)
          ]),
          h("span", { class: "text-sm font-semibold text-gray-800" }, [props.table.label]),
          h("span", { class: "arabic text-sm text-gray-500" }, [props.table.labelArabic]),
          indonesian ? h("span", { class: "ml-auto rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600" }, [indonesian]) : null,
        ]),
        h("div", { class: "overflow-x-auto" }, [
          h("table", { class: "w-full", dir: "rtl" }, [
            h("thead", [
              h("tr", { class: "border-b border-gray-50 text-xs font-medium text-gray-400" }, [
                h("th", { class: "px-4 py-2 text-right" }, "Dhomir"),
                h("th", { class: "px-4 py-2 text-center" }, "Bentuk Arab"),
              ]),
            ]),
            h("tbody", [
              props.table.rows.map((row) =>
                h("tr", { key: row.pronounId, class: "border-b border-gray-50 transition-colors hover:bg-gray-50/50" }, [
                  h("td", { class: "px-4 py-2" }, [
                    h("span", { class: "arabic text-sm text-gray-600" }, [row.pronoun]),
                  ]),
                  h("td", { class: "px-4 py-2 text-center" }, [
                    h("span", { class: "arabic text-lg font-medium text-gray-800" }, [row.arabic]),
                  ]),
                ])
              ),
            ]),
          ]),
        ]),
      ]);
    };
  },
});

const inputText = ref("");
const isAnalyzing = ref(false);
const result = ref<SentenceAnalysis | null>(null);
const error = ref<string | null>(null);
const showStats = ref(false);
const showAISettings = ref(false);

// AI Settings
const aiProvider = ref("none");
const aiApiKey = ref("");
const aiModel = ref("gpt-4o-mini");
const useAI = ref(false);

// Tashrif Modal
const showTashrifModal = ref(false);
const selectedTashrif = ref<TashrifData | null>(null);
const selectedTokenText = ref("");

const sampleSentences = [
  "يَسْتَغْفِرُ اللهَ",
  "سَلِمَ الرَّجُلُ",
  "يَذْهَبُ الطَّالِبُ إِلَى الْمَدْرَسَةِ",
  "قَرَأْتُ الْكِتَابَ",
  "عَلَّمَ الْمُعَلِّمُ الطُّلَّابَ",
  "اجْتَهَدَ الطَّالِبُ فِي الدِّرَاسَةِ",
  "يَكْتُبُ الدَّرْسَ",
  "انْطَلَقَ الْمُسَافِرُ",
];

const hasResults = computed(() => result.value !== null && result.value.tokens.length > 0);

const aiStatusText = computed(() => {
  if (useAI.value && aiApiKey.value) return "AI Aktif";
  if (useAI.value && !aiApiKey.value) return "AI: Isi API Key";
  return "AI Nonaktif";
});

const aiStatusClass = computed(() => {
  if (useAI.value && aiApiKey.value) return "bg-green-100 text-green-700 border-green-200";
  return "bg-gray-100 text-gray-500 border-gray-200";
});

function getRumusBadgeClass(rumus: string | null): string {
  if (!rumus) return "rumus-badge-unknown";
  const prefix = rumus.charAt(0);
  switch (prefix) {
    case "3": return "rumus-badge-3";
    case "4": return "rumus-badge-4";
    case "5": return "rumus-badge-5";
    case "6": return "rumus-badge-6";
    default: return "rumus-badge-unknown";
  }
}

function getConfidenceColor(confidence: number): string {
  if (confidence >= 0.9) return "bg-green-500";
  if (confidence >= 0.5) return "bg-yellow-500";
  return "bg-red-400";
}

function getSourceLabel(source: string): string {
  switch (source) {
    case "database": return "Database";
    case "ai_fallback": return "AI";
    case "heuristic": return "Perkiraan";
    default: return source;
  }
}

function getSourceBadgeClass(source: string): string {
  switch (source) {
    case "database": return "bg-green-100 text-green-700 border-green-200";
    case "ai_fallback": return "bg-purple-100 text-purple-700 border-purple-200";
    case "heuristic": return "bg-yellow-100 text-yellow-700 border-yellow-200";
    default: return "bg-gray-100 text-gray-600 border-gray-200";
  }
}

function applyAISettings() {
  configureAI({
    provider: useAI.value && aiApiKey.value ? (aiProvider.value as AIProvider) : "none",
    apiKey: aiApiKey.value,
    model: aiModel.value,
  });
}

async function analyze() {
  if (!inputText.value.trim()) return;

  isAnalyzing.value = true;
  error.value = null;
  result.value = null;

  try {
    if (useAI.value && aiApiKey.value) {
      applyAISettings();
      const analysis = await analyzeSentenceWithAI(inputText.value);
      result.value = analysis;
    } else {
      // Ensure AI is disabled for sync analysis
      configureAI({ provider: "none", apiKey: "" });
      const analysis = analyzeSentence(inputText.value);
      result.value = analysis;
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : "Terjadi kesalahan saat menganalisis";
  } finally {
    isAnalyzing.value = false;
  }
}

function loadSample(sample: string) {
  inputText.value = sample;
  analyze();
}

function showTashrif(token: { chapterId?: string; token: string; rumus: string | null; wazan?: string | null; source?: string }) {
  if (!token.rumus) return;

  if (token.chapterId) {
    // DB-sourced token: get full Tashrif from chapter data
    const data = getTashrifByChapterId(token.chapterId);
    if (data) {
      selectedTashrif.value = data;
      selectedTokenText.value = token.token;
      showTashrifModal.value = true;
      return;
    }
  }

  // Heuristic/AI token: show a simplified modal with Rumus info + Wazan pattern
  // Build a minimal TashrifData from the guessed Wazan and Rumus
  const rumusNameMap: Record<string, string> = {
    "3A": "Fa'ala - Yaf'alu", "3B": "Fa'ala - Yaf'ilu", "3C": "Fa'ala - Yaf'alu",
    "4A": "Fa''ala", "4B": "Faa'ala", "4C": "Af'ala", "4D": "Fa'lala",
    "5A": "Tafa''ala", "5B": "Tafaa'ala", "5C": "Ifta'ala", "5D": "Inf'ala", "5E": "If'alla",
    "6": "Istaf'ala",
  };
  const wazanTitle = token.wazan || "—";
  selectedTashrif.value = {
    chapterId: "",
    wazanTitle,
    verbType: "",
    formId: "",
    rumus: token.rumus as any,
    rumusName: rumusNameMap[token.rumus] || "",
    rumusDescription: "Hasil perkiraan (heuristik)",
    exampleRoot: "—",
    madhi: null,
    mudhori: null,
    amr: null,
    nahi: null,
    masdar: null,
    isimFail: null,
    isimMaful: null,
    zamani: null,
  };
  selectedTokenText.value = token.token;
  showTashrifModal.value = true;
}

function closeTashrifModal() {
  showTashrifModal.value = false;
  selectedTashrif.value = null;
}

function clearAnalysis() {
  inputText.value = "";
  result.value = null;
  error.value = null;
}

onMounted(() => {
  initializeEngine();
  const savedConfig = getConfig();
  if (savedConfig.provider !== "none" && savedConfig.apiKey) {
    useAI.value = true;
    aiProvider.value = savedConfig.provider;
    aiApiKey.value = savedConfig.apiKey;
    aiModel.value = savedConfig.model;
  }
});
</script>

<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50" dir="ltr">
    <header class="border-b border-gray-200 bg-white/80 backdrop-blur-sm">
      <div class="mx-auto max-w-5xl px-4 py-6">
        <div class="flex items-center justify-between">
          <div>
            <h1 class="text-3xl font-bold text-gray-900">IRAB</h1>
            <p class="mt-1 text-sm text-gray-500">
              تحليل الصرف العربي — Analisis Morfologi Bahasa Arab
            </p>
          </div>
          <div class="flex items-center gap-3">
            <span
              class="rounded-full border px-3 py-1 text-xs font-medium"
              :class="aiStatusClass"
            >
              {{ aiStatusText }}
            </span>
            <span class="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-600">
              Stage 1
            </span>
          </div>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-5xl px-4 py-8">
      <div class="mb-8 text-center">
        <p class="text-base text-gray-600">
          Tempel kalimat Bahasa Arab untuk melihat analisis
          <span class="font-semibold text-gray-900">Wazan</span>
          (pola morfologi) kata per kata
        </p>
      </div>

      <!-- AI Settings Panel -->
      <section class="mb-6">
        <button
          class="flex w-full items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-600 transition-all hover:bg-gray-50"
          @click="showAISettings = !showAISettings"
        >
          <span>⚙️ Pengaturan AI</span>
          <span class="text-xs text-gray-400">{{ showAISettings ? "▲" : "▼" }}</span>
        </button>

        <div v-if="showAISettings" class="mt-2 rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div class="flex items-center gap-3">
              <input
                id="use-ai"
                v-model="useAI"
                type="checkbox"
                class="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label for="use-ai" class="text-sm font-medium text-gray-700">
                Gunakan AI untuk kata tidak dikenal
              </label>
            </div>

            <div>
              <label class="block text-xs font-medium text-gray-500">Provider</label>
              <select
                v-model="aiProvider"
                class="mt-1 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-700"
                :disabled="!useAI"
              >
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic</option>
                <option value="ollama">Ollama (Local)</option>
                <option value="none">Tidak Ada</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-medium text-gray-500">API Key</label>
              <input
                v-model="aiApiKey"
                type="password"
                placeholder="sk-..."
                class="mt-1 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-700"
                :disabled="!useAI"
              />
            </div>

            <div>
              <label class="block text-xs font-medium text-gray-500">Model</label>
              <input
                v-model="aiModel"
                type="text"
                placeholder="gpt-4o-mini"
                class="mt-1 w-full rounded-md border border-gray-200 bg-gray-50 px-3 py-1.5 text-sm text-gray-700"
                :disabled="!useAI"
              />
            </div>
          </div>
          <p v-if="useAI && !aiApiKey" class="mt-2 text-xs text-amber-600">
            Masukkan API Key untuk mengaktifkan analisis AI
          </p>
        </div>
      </section>

      <section class="mb-8">
        <div class="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <textarea
            v-model="inputText"
            dir="rtl"
            rows="3"
            placeholder="الصق الجملة العربية هنا..."
            class="arabic w-full resize-none rounded-lg border border-gray-200 bg-gray-50 p-4 text-gray-900 placeholder-gray-400 outline-none transition-colors focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
          ></textarea>

          <div class="mt-4 flex items-center justify-between">
            <div class="flex gap-2">
              <button
                class="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-all hover:bg-blue-700 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="!inputText.trim() || isAnalyzing"
                @click="analyze"
              >
                <span v-if="isAnalyzing">⏳ Menganalisis...</span>
                <span v-else>🔍 Analisis</span>
              </button>
              <button
                v-if="inputText.trim()"
                class="rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition-all hover:bg-gray-50"
                @click="clearAnalysis"
              >
                ✕ Hapus
              </button>
            </div>
          </div>

          <div class="mt-4 border-t border-gray-100 pt-4">
            <p class="mb-2 text-xs font-medium uppercase tracking-wider text-gray-400">
              Contoh Kalimat
            </p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="sample in sampleSentences"
                :key="sample"
                class="arabic-sm rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-gray-700 transition-all hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                @click="loadSample(sample)"
              >
                {{ sample }}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section v-if="error" class="mb-8 rounded-xl border border-red-200 bg-red-50 p-4">
        <p class="text-sm text-red-700">{{ error }}</p>
      </section>

      <section v-if="isAnalyzing" class="mb-8 rounded-xl border border-gray-200 bg-white p-12 shadow-sm">
        <div class="text-center">
          <div class="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
          <p class="mt-4 text-sm text-gray-500">Menganalisis kalimat...</p>
        </div>
      </section>

      <section v-if="hasResults" class="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div class="border-b border-gray-100 px-6 py-4">
          <div class="flex items-center justify-between">
            <h2 class="text-lg font-semibold text-gray-900">Hasil Analisis</h2>
            <div class="flex items-center gap-3">
              <span class="text-xs text-gray-400">
                {{ result?.durationMs }}ms
              </span>
              <span class="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-500">
                {{ result?.tokens.length }} kata
              </span>
            </div>
          </div>

          <div class="mt-2 flex gap-4 text-xs text-gray-400">
            <span>Database: {{ result?.stats.knownTokens }}</span>
            <span v-if="result?.stats.aiTokens">AI: {{ result?.stats.aiTokens }}</span>
            <span>Perkiraan: {{ result?.stats.heuristicTokens }}</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-right" dir="rtl">
            <thead>
              <tr class="border-b border-gray-100 text-xs font-medium uppercase tracking-wider text-gray-500">
                <th class="px-4 py-3 text-right">Token</th>
                <th class="px-4 py-3 text-right">Root</th>
                <th class="px-4 py-3 text-right">Wazan</th>
                <th class="px-4 py-3 text-center">Rumus</th>
                <th class="px-4 py-3 text-right">Jenis</th>
                <th class="px-4 py-3 text-right">Dhomir</th>
                <th class="px-4 py-3 text-right">Arti</th>
                <th class="px-4 py-3 text-center">Keyakinan</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(token, idx) in result?.tokens"
                :key="idx"
                class="border-b border-gray-50 transition-colors hover:bg-blue-50/50"
                :class="{ 'bg-gray-50/50': token.isParticle }"
              >
                <td class="px-4 py-3">
                  <div class="arabic text-lg">{{ token.token }}</div>
                  <div v-if="token.isParticle" class="mt-0.5 text-[10px] text-gray-400">partikel</div>
                </td>
                <td class="px-4 py-3">
                  <span v-if="token.root" class="arabic text-base font-semibold text-gray-800">{{ token.root }}</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3">
                  <span v-if="token.wazan" class="arabic-sm text-gray-700">{{ token.wazan }}</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3 text-center">
                  <span
                    v-if="token.rumus"
                    class="inline-block cursor-pointer rounded-md px-2 py-0.5 text-xs font-semibold transition-all hover:scale-110 hover:shadow-md active:scale-95"
                    :class="getRumusBadgeClass(token.rumus)"
                    :title="token.chapterId ? 'Klik untuk lihat Tashrif lengkap' : ''"
                    @click="showTashrif(token)"
                  >
                    {{ token.rumus }}
                  </span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3">
                  <span v-if="token.type" class="text-sm text-gray-700">{{ token.type }}</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3">
                  <span v-if="token.dhomir" class="text-sm text-gray-700">{{ token.dhomir }}</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3">
                  <span v-if="token.meaning" class="text-sm text-gray-700">{{ token.meaning }}</span>
                  <span v-else class="text-gray-300">—</span>
                </td>
                <td class="px-4 py-3 text-center">
                  <div class="flex flex-col items-center gap-1">
                    <div class="flex items-center gap-1.5">
                      <span
                        class="inline-block h-2 w-2 rounded-full"
                        :class="getConfidenceColor(token.confidence)"
                      ></span>
                      <span class="text-xs font-medium text-gray-500">
                        {{ Math.round(token.confidence * 100) }}%
                      </span>
                    </div>
                    <span
                      class="rounded border px-1.5 py-0.5 text-[10px] font-medium"
                      :class="getSourceBadgeClass(token.source)"
                    >
                      {{ getSourceLabel(token.source) }}
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="border-t border-gray-100 px-6 py-3">
          <button
            class="text-xs text-gray-400 hover:text-gray-600"
            @click="showStats = !showStats"
          >
            {{ showStats ? "Sembunyikan" : "Tampilkan" }} statistik engine
          </button>
          <div v-if="showStats" class="mt-2 grid grid-cols-4 gap-4 text-xs text-gray-500">
            <div>
              <span class="font-medium text-gray-700">{{ result?.stats.totalPatterns }}</span>
              total pola
            </div>
            <div>
              <span class="font-medium text-green-600">{{ result?.stats.knownTokens }}</span>
              database
            </div>
            <div>
              <span class="font-medium text-purple-600">{{ result?.stats.aiTokens }}</span>
              AI
            </div>
            <div>
              <span class="font-medium text-yellow-600">{{ result?.stats.heuristicTokens }}</span>
              perkiraan
            </div>
          </div>
        </div>
      </section>

      <section
        v-if="!hasResults && !isAnalyzing && !error"
        class="rounded-xl border border-gray-200 bg-white p-12 shadow-sm"
      >
        <div class="text-center text-gray-400">
          <p class="arabic text-5xl opacity-20">
            {{ inputText.trim() || "🔍" }}
          </p>
          <p v-if="!inputText.trim()" class="mt-4 text-sm">
            Masukkan kalimat Arab dan klik "Analisis" untuk memulai
          </p>
          <p v-else class="mt-4 text-sm text-gray-500">
            Klik "Analisis" untuk melihat hasil
          </p>
        </div>
      </section>
    </main>

    <footer class="border-t border-gray-200 bg-white/50 py-4 text-center text-xs text-gray-400">
      IRAB v0.1.0 — Arabic Morphological Analyzer
    </footer>
  </div>

  <!-- Tashrif Modal Overlay -->
  <Teleport to="body">
    <div
      v-if="showTashrifModal && selectedTashrif"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
      @click.self="closeTashrifModal"
    >
      <div
        class="mx-auto max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl"
        dir="ltr"
      >
        <!-- Modal Header -->
        <div class="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <div class="flex items-center gap-3">
            <h3 class="text-lg font-semibold text-gray-900">
              Tashrif Lengkap
            </h3>
            <span class="arabic text-base text-gray-500">{{ selectedTokenText }}</span>
            <span
              class="rounded-md px-2 py-0.5 text-xs font-semibold"
              :class="getRumusBadgeClass(selectedTashrif.rumus)"
            >
              {{ selectedTashrif.rumus }}
            </span>
          </div>
          <button
            class="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
            @click="closeTashrifModal"
          >
            ✕
          </button>
        </div>

        <div class="px-6 py-4">
          <!-- Rumus Info -->
          <div class="mb-6 rounded-lg bg-gray-50 p-4">
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span class="text-xs font-medium uppercase tracking-wider text-gray-400">Rumus</span>
                <p class="mt-0.5 font-semibold text-gray-800">{{ selectedTashrif.rumus }} — {{ selectedTashrif.rumusName }}</p>
              </div>
              <div>
                <span class="text-xs font-medium uppercase tracking-wider text-gray-400">Wazan</span>
                <p class="mt-0.5 arabic text-base font-semibold text-gray-800">{{ selectedTashrif.wazanTitle }}</p>
              </div>
              <div>
                <span class="text-xs font-medium uppercase tracking-wider text-gray-400">Deskripsi</span>
                <p class="mt-0.5 text-gray-700">{{ selectedTashrif.rumusDescription || '—' }}</p>
              </div>
              <div>
                <span class="text-xs font-medium uppercase tracking-wider text-gray-400">Contoh Root</span>
                <p class="mt-0.5 arabic text-base font-semibold text-gray-800">{{ selectedTashrif.exampleRoot || '—' }}</p>
              </div>
            </div>
          </div>

          <!-- Conjugation Tables -->
          <div class="space-y-6">
            <!-- 1. Fi'il Madhi -->
            <TashrifTable
              v-if="selectedTashrif.madhi"
              :table="selectedTashrif.madhi"
              :number="1"
            />

            <!-- 2. Fi'il Mudhori' -->
            <TashrifTable
              v-if="selectedTashrif.mudhori"
              :table="selectedTashrif.mudhori"
              :number="2"
            />

            <!-- 3. Fi'il Amr -->
            <TashrifTable
              v-if="selectedTashrif.amr"
              :table="selectedTashrif.amr"
              :number="3"
            />

            <!-- 4. Fi'il Nahi -->
            <TashrifTable
              v-if="selectedTashrif.nahi"
              :table="selectedTashrif.nahi"
              :number="4"
            />

            <!-- 5. Mashdar -->
            <div v-if="selectedTashrif.masdar" class="rounded-lg border border-gray-100 bg-white">
              <div class="flex items-center gap-2 border-b border-gray-50 bg-gray-50/50 px-4 py-2.5">
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">5</span>
                <span class="text-sm font-semibold text-gray-800">{{ selectedTashrif.masdar.label }}</span>
                <span class="arabic text-sm text-gray-500">{{ selectedTashrif.masdar.labelArabic }}</span>
                <span class="ml-auto rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-700">Kata Dasar Verbal</span>
              </div>
              <div class="p-4">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(form, fi) in selectedTashrif.masdar.arabic"
                    :key="fi"
                    class="arabic rounded-md bg-emerald-50 px-3 py-1.5 text-lg font-medium text-emerald-800"
                  >
                    {{ form }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 6. Isim Fa'il -->
            <div v-if="selectedTashrif.isimFail" class="rounded-lg border border-gray-100 bg-white">
              <div class="flex items-center gap-2 border-b border-gray-50 bg-gray-50/50 px-4 py-2.5">
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">6</span>
                <span class="text-sm font-semibold text-gray-800">{{ selectedTashrif.isimFail.label }}</span>
                <span class="arabic text-sm text-gray-500">{{ selectedTashrif.isimFail.labelArabic }}</span>
                <span class="ml-auto rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700">Pelaku (Subjek)</span>
              </div>
              <div class="p-4">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(form, fi) in selectedTashrif.isimFail.arabic"
                    :key="fi"
                    class="arabic rounded-md bg-blue-50 px-3 py-1.5 text-lg font-medium text-blue-800"
                  >
                    {{ form }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 7. Isim Maf'ul -->
            <div v-if="selectedTashrif.isimMaful" class="rounded-lg border border-gray-100 bg-white">
              <div class="flex items-center gap-2 border-b border-gray-50 bg-gray-50/50 px-4 py-2.5">
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-purple-100 text-xs font-bold text-purple-700">7</span>
                <span class="text-sm font-semibold text-gray-800">{{ selectedTashrif.isimMaful.label }}</span>
                <span class="arabic text-sm text-gray-500">{{ selectedTashrif.isimMaful.labelArabic }}</span>
                <span class="ml-auto rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-medium text-purple-700">Objek (Yang Dikenai)</span>
              </div>
              <div class="p-4">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(form, fi) in selectedTashrif.isimMaful.arabic"
                    :key="fi"
                    class="arabic rounded-md bg-purple-50 px-3 py-1.5 text-lg font-medium text-purple-800"
                  >
                    {{ form }}
                  </span>
                </div>
              </div>
            </div>

            <!-- 8. Zamani -->
            <div v-if="selectedTashrif.zamani" class="rounded-lg border border-gray-100 bg-white">
              <div class="flex items-center gap-2 border-b border-gray-50 bg-gray-50/50 px-4 py-2.5">
                <span class="flex h-6 w-6 items-center justify-center rounded-full bg-amber-100 text-xs font-bold text-amber-700">8</span>
                <span class="text-sm font-semibold text-gray-800">{{ selectedTashrif.zamani.label }}</span>
                <span class="arabic text-sm text-gray-500">{{ selectedTashrif.zamani.labelArabic }}</span>
                <span class="ml-auto rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-700">Waktu/Tempat</span>
              </div>
              <div class="p-4">
                <div class="flex flex-wrap gap-2">
                  <span
                    v-for="(form, fi) in selectedTashrif.zamani.arabic"
                    :key="fi"
                    class="arabic rounded-md bg-amber-50 px-3 py-1.5 text-lg font-medium text-amber-800"
                  >
                    {{ form }}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div class="mt-6 text-center text-xs text-gray-400">
            Data dari @arabiyya/sarf — Tashrif Istilahi (8 bentuk)
          </div>
        </div>
      </div>
    </div>
  </Teleport>

</template>

