import { createHash } from 'node:crypto';
import { GoogleGenAI, Type } from '@google/genai';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PARAMETER_PEMIMPIN,
  PERILAKU_KUNCI,
  PERTANYAAN_POKOK_BY_JALUR,
  PROFIL_PEMIMPIN,
} from '../data/master-data.ts';
import { findModul } from '../lib/modul-lookup.ts';
import {
  checkStep2To3MatrixAlignment,
  getT2IndicatorsForSelection,
  rankPkT1ForKarakters,
} from '../lib/matrix-scoring.ts';
import type { AiRecommendationItem, CrosscheckResult } from '../types/form.ts';
import { logAiUsage } from './store.ts';

const PRIMARY_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_GEMINI_MODELS = Array.from(
  new Set([
    PRIMARY_GEMINI_MODEL,
    'gemini-3.5-flash-lite',
    'gemini-3.1-flash-lite',
    'gemini-3.5-flash',
  ])
);
const MODEL_TIMEOUT_MS = 12_000;

function isRetryableModelError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  if (status === 404 || status === 429 || status === 500 || status === 503) {
    return true;
  }
  const name = (err as { name?: string })?.name;
  if (name === 'TimeoutError' || name === 'AbortError') {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err);
  return /503|429|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|high demand|timeout|aborted/i.test(
    msg
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  let lastError: unknown;
  for (const model of FALLBACK_GEMINI_MODELS) {
    try {
      return await ai.models.generateContent({
        ...params,
        model,
        config: {
          ...params.config,
          abortSignal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
        },
      });
    } catch (err) {
      lastError = err;
      if (!isRetryableModelError(err)) {
        throw err;
      }
      console.warn(`[gemini] Model ${model} unavailable, trying fallback...`);
    }
  }
  throw lastError;
}

const memoryCache = new Map<string, { data: unknown; expiresAt: number }>();
const MAX_CACHE_ENTRIES = 400;

function hashKey(prefix: string, payload: unknown): string {
  return createHash('sha256')
    .update(`${prefix}:${JSON.stringify(payload)}`)
    .digest('hex');
}

function pruneCache(): void {
  const now = Date.now();
  for (const [key, entry] of memoryCache) {
    if (entry.expiresAt <= now) memoryCache.delete(key);
  }
  // Drop oldest entries first if still over budget (Map preserves insertion order).
  while (memoryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey === undefined) break;
    memoryCache.delete(oldestKey);
  }
}

function getCached<T>(key: string): T | null {
  const hit = memoryCache.get(key);
  if (hit && hit.expiresAt > Date.now()) {
    return hit.data as T;
  }
  if (hit) memoryCache.delete(key);
  return null;
}

function setCached(key: string, data: unknown, ttlSeconds: number): void {
  if (memoryCache.has(key)) memoryCache.delete(key);
  if (memoryCache.size >= MAX_CACHE_ENTRIES) pruneCache();
  memoryCache.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000 });
}

let aiClient: GoogleGenAI | null = null;
let aiClientApiKey = '';

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY belum dikonfigurasi pada server.');
  }
  // Reuse the SDK client (and its HTTP connection pool) across requests.
  if (!aiClient || aiClientApiKey !== apiKey) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    aiClientApiKey = apiKey;
  }
  return aiClient;
}

function parseJsonSafe<T>(raw: string | undefined): T {
  const cleaned = (raw ?? '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Respons AI bukan JSON yang valid.');
  }
}

export async function generateRecommendations(params: {
  step: 1 | 2 | 3;
  formId?: string;
  context: {
    kodeMateri?: string;
    namaMateri?: string;
    jalur?: string;
    kuIds?: number[];
    profilIds?: number[];
    karakterIds?: number[];
    jenjangSasaran?: string[];
    profilPeserta?: string;
    deskripsiSingkat?: string;
    tujuanUmum?: string;
    konteksKebutuhan?: string;
    hasilDiharapkan?: string;
  };
}): Promise<{ recommendations: AiRecommendationItem[]; cached: boolean; latencyMs: number }> {
  const { step, context, formId } = params;
  const key = hashKey(`rec:step${step}`, context);
  const cached = getCached<AiRecommendationItem[]>(key);
  if (cached) {
    void logAiUsage({
      formId,
      tipe: 'recommend',
      inputHash: key,
      latencyMs: 1,
      cached: true,
      createdAt: new Date().toISOString(),
    });
    return { recommendations: cached, cached: true, latencyMs: 1 };
  }

  const ai = createAiClient();
  const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));
  const extraContext = [
    context.jenjangSasaran?.length ? `- Jenjang Sasaran: ${context.jenjangSasaran.join(', ')}` : '',
    context.profilPeserta?.trim() ? `- Profil Peserta: ${context.profilPeserta.trim()}` : '',
    context.deskripsiSingkat?.trim() ? `- Deskripsi Materi: ${context.deskripsiSingkat.trim()}` : '',
    context.tujuanUmum?.trim() ? `- Tujuan Umum: ${context.tujuanUmum.trim()}` : '',
    context.konteksKebutuhan?.trim() ? `- Konteks Kebutuhan: ${context.konteksKebutuhan.trim()}` : '',
    context.hasilDiharapkan?.trim() ? `- Hasil Diharapkan: ${context.hasilDiharapkan.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  const extraBlock = extraContext ? `\n${extraContext}` : '';
  let prompt = '';

  if (step === 1) {
    const listText = KEMAMPUAN_UTAMA.map(
      (ku) => `- ID ${ku.id} (Profil ${ku.profilId}: ${profilMap.get(ku.profilId)}): ${ku.nama}`
    ).join('\n');

    prompt = `Anda adalah ahli teologi dan kepemimpinan gereja yang memahami PKUPPG III GPIB.
Konteks Materi Bina:
- Kode Modul: ${context.kodeMateri || '-'}
- Nama Materi: ${context.namaMateri || '-'}
- Jalur: ${context.jalur || '-'}${extraBlock}

Tugas: Dari 14 Kemampuan Utama berikut, pilih tepat 3 ID yang PALING RELEVAN dengan materi ini, urutkan dari skor tertinggi (rank 1 sampai 3), berikan skor 0-100 dan alasan singkat 1-2 kalimat dalam bahasa Indonesia.

Daftar Kemampuan Utama:
${listText}`;
  } else if (step === 2) {
    const selectedKu = KEMAMPUAN_UTAMA.filter((ku) => (context.kuIds ?? []).includes(ku.id))
      .map((ku) => `- KU #${ku.id} (Profil ${ku.profilId}): ${ku.nama}`)
      .join('\n');
    const karakterText = KARAKTER_KRISTUS.map(
      (k) => `- ID ${k.id}: ${k.nama} — ${k.definisi}`
    ).join('\n');

    prompt = `Anda adalah ahli spiritualitas Kristen yang memahami Kamus Kompetensi GPIB.
Konteks:
- Materi: ${context.namaMateri || '-'} (${context.jalur || '-'})${extraBlock}
- Kemampuan Utama terpilih:
${selectedKu || '(belum dipilih)'}

Tugas: Dari 35 Karakter Kristus berikut, pilih tepat 3 ID yang PALING MENDUKUNG tumbuhnya Kemampuan Utama di atas. Urutkan rank 1-3, beri skor 0-100 dan alasan singkat 1-2 kalimat dalam bahasa Indonesia.

Daftar Karakter Kristus:
${karakterText}`;
  } else {
    const allowedProfilIds =
      context.profilIds && context.profilIds.length > 0
        ? context.profilIds
        : Array.from(
            new Set(
              KEMAMPUAN_UTAMA.filter((ku) => (context.kuIds ?? []).includes(ku.id)).map(
                (ku) => ku.profilId
              )
            )
          );

    const candidatePks =
      allowedProfilIds.length > 0
        ? PERILAKU_KUNCI.filter((pk) => allowedProfilIds.includes(pk.profilId))
        : PERILAKU_KUNCI;

    const selectedKu = KEMAMPUAN_UTAMA.filter((ku) => (context.kuIds ?? []).includes(ku.id))
      .map((ku) => `- KU #${ku.id}: ${ku.nama}`)
      .join('\n');
    const selectedKarakter = KARAKTER_KRISTUS.filter((k) =>
      (context.karakterIds ?? []).includes(k.id)
    )
      .map((k) => `- ${k.nama}: ${k.definisi}`)
      .join('\n');
    const ranked = rankPkT1ForKarakters(context.karakterIds ?? [], allowedProfilIds);
    const pkText = ranked
      .map(
        (pk) =>
          `- ID ${pk.pkT1Id} (Profil ${pk.profilId}, Matriks T1↔T2: ${pk.directCount} L, ${pk.supportCount} P, Skor Matriks ${pk.normalizedScore}): ${pk.deskripsi}`
      )
      .join('\n');

    prompt = `Anda adalah ahli pembentukan kompetensi pemimpin GPIB (PKUPPG III).
Konteks:
- Materi: ${context.namaMateri || '-'}${extraBlock}
- Profil Pemimpin terpilih: ${allowedProfilIds.map((id) => `Profil ${id}: ${profilMap.get(id)}`).join('; ') || '-'}
- KU terpilih:
${selectedKu || '-'}
- Karakter Kristus terpilih:
${selectedKarakter || '-'}

Tugas: Dari daftar Perilaku Kunci berikut (sudah dihitung keterhubungannya terhadap Karakter Kristus lewat matriks L=Langsung, P=Penunjang), pilih tepat 3 ID yang PALING NYATA dan terukur terlihat setelah peserta mengikuti materi ini. Prioritaskan yang memiliki tautan L (Langsung) tinggi. Pastikan ID hanya berasal dari daftar di bawah. Urutkan rank 1-3, beri skor 0-100 dan alasan singkat 1-2 kalimat dalam bahasa Indonesia.

Daftar Perilaku Kunci:
${pkText}`;
  }

  const start = Date.now();
  const response = await generateContentWithFallback(ai, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          recommendations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                rank: { type: Type.INTEGER },
                id: { type: Type.INTEGER },
                score: { type: Type.INTEGER },
                reason: { type: Type.STRING },
              },
              required: ['rank', 'id', 'score', 'reason'],
            },
          },
        },
        required: ['recommendations'],
      },
    },
  });
  const latencyMs = Date.now() - start;

  const parsed = parseJsonSafe<{ recommendations: AiRecommendationItem[] }>(response.text);
  const enriched = (parsed.recommendations ?? []).slice(0, 3).map((rec, index) => {
    if (step === 1) {
      const ku = KEMAMPUAN_UTAMA.find((k) => k.id === rec.id);
      return {
        rank: rec.rank || index + 1,
        id: rec.id,
        score: Math.max(0, Math.min(100, Math.round(rec.score))),
        reason: rec.reason,
        nama: ku?.nama,
        profilId: ku?.profilId,
        profilNama: ku ? profilMap.get(ku.profilId) : undefined,
      };
    }
    if (step === 2) {
      const kar = KARAKTER_KRISTUS.find((k) => k.id === rec.id);
      return {
        rank: rec.rank || index + 1,
        id: rec.id,
        score: Math.max(0, Math.min(100, Math.round(rec.score))),
        reason: rec.reason,
        nama: kar?.nama,
      };
    }
    const pk = PERILAKU_KUNCI.find((p) => p.id === rec.id);
    return {
      rank: rec.rank || index + 1,
      id: rec.id,
      score: Math.max(0, Math.min(100, Math.round(rec.score))),
      reason: rec.reason,
      nama: pk?.deskripsi,
      profilId: pk?.profilId,
      profilNama: pk ? profilMap.get(pk.profilId) : undefined,
    };
  });

  setCached(key, enriched, 86400);
  void logAiUsage({
    formId,
    tipe: 'recommend',
    inputHash: key,
    latencyMs,
    cached: false,
    createdAt: new Date().toISOString(),
  });

  return { recommendations: enriched, cached: false, latencyMs };
}

export async function runAiCrosscheck(params: {
  formId?: string;
  namaMateri: string;
  jalur: string;
  deskripsiSingkat?: string;
  tujuanUmum?: string;
  kuIds: number[];
  karakterIds: number[];
  pkIds: number[];
  step4: {
    sikapSpiritual: string;
    sikapSosial: string;
    pengetahuan: string;
    keterampilan: string;
    parameterPerRanah?: Record<string, string | undefined>;
  };
}): Promise<CrosscheckResult> {
  const key = hashKey('crosscheck', params);
  const cached = getCached<CrosscheckResult>(key);
  if (cached) {
    void logAiUsage({
      formId: params.formId,
      tipe: 'crosscheck',
      inputHash: key,
      latencyMs: 1,
      cached: true,
      createdAt: new Date().toISOString(),
    });
    return cached;
  }

  const ai = createAiClient();
  const kuSummary = KEMAMPUAN_UTAMA.filter((k) => params.kuIds.includes(k.id))
    .map((k) => `KU #${k.id} (Profil ${k.profilId}): ${k.nama}`)
    .join('\n');
  const karakterSummary = KARAKTER_KRISTUS.filter((k) => params.karakterIds.includes(k.id))
    .map((k) => `Karakter #${k.id} ${k.nama}: ${k.definisi}`)
    .join('\n');
  const pkSummary = PERILAKU_KUNCI.filter((p) => params.pkIds.includes(p.id))
    .map((p) => `PK #${p.id} (Profil ${p.profilId}): ${p.deskripsi}`)
    .join('\n');
  const matrixAlign = checkStep2To3MatrixAlignment(params.karakterIds, params.pkIds);
  const t2Summary = getT2IndicatorsForSelection(params.pkIds, params.karakterIds)
    .slice(0, 8)
    .map((t) => `[${t.tipe}] T2 #${t.t2.id} (${t.karakterNama}): ${t.t2.deskripsi}`)
    .join('\n');
  const extraCtx = [
    params.deskripsiSingkat?.trim() ? `- Deskripsi Materi: ${params.deskripsiSingkat.trim()}` : '',
    params.tujuanUmum?.trim() ? `- Tujuan Umum: ${params.tujuanUmum.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Anda adalah auditor konsistensi kurikulum bina GPIB (PKUPPG III).
Evaluasi konsistensi antara Langkah 1 s/d Langkah 4 untuk materi "${params.namaMateri}" (Jalur: ${params.jalur}):
${extraCtx ? `\nKonteks Bagian 0:\n${extraCtx}\n` : ''}
Langkah 1 (Kemampuan Utama):
${kuSummary || '(kosong)'}

Langkah 2 (Karakter Kristus):
${karakterSummary || '(kosong)'}

Langkah 3 (Perilaku Kunci):
${pkSummary || '(kosong)'}

Hasil Matriks Resmi T1↔T2 (L=Langsung, P=Penunjang, T=Tidak Langsung):
- Status Matriks: ${matrixAlign.status.toUpperCase()} — ${matrixAlign.message}
${t2Summary ? `Indikator T2 Teramati:\n${t2Summary}` : ''}

Langkah 4 (TIK):
- Sikap Spiritual${params.step4.parameterPerRanah?.sikapSpiritual ? ` (${params.step4.parameterPerRanah.sikapSpiritual})` : ''}: ${params.step4.sikapSpiritual || '(kosong)'}
- Sikap Sosial${params.step4.parameterPerRanah?.sikapSosial ? ` (${params.step4.parameterPerRanah.sikapSosial})` : ''}: ${params.step4.sikapSosial || '(kosong)'}
- Pengetahuan${params.step4.parameterPerRanah?.pengetahuan ? ` (${params.step4.parameterPerRanah.pengetahuan})` : ''}: ${params.step4.pengetahuan || '(kosong)'}
- Keterampilan${params.step4.parameterPerRanah?.keterampilan ? ` (${params.step4.parameterPerRanah.keterampilan})` : ''}: ${params.step4.keterampilan || '(kosong)'}

Periksa tepat 3 aspek:
1. type: "pk_profil_match" — apakah semua PK berasal dari profil yang dipilih di Langkah 1?
2. type: "karakter_ku_alignment" — apakah Karakter Kristus sinergis mendukung KU dan bertautan L/P ke PK pada matriks T1↔T2?
3. type: "tik_reflection" — apakah keempat TIK mencerminkan pilihan Langkah 1–3 serta indikator T2?

Berikan overallScore (0-100), status ("pass" | "warning" | "fail"), message singkat, dan suggestion konkret (atau string kosong jika pass) dalam bahasa Indonesia.`;

  const start = Date.now();
  const response = await generateContentWithFallback(ai, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER },
          checks: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING },
                status: { type: Type.STRING },
                message: { type: Type.STRING },
                suggestion: { type: Type.STRING },
              },
              required: ['type', 'status', 'message'],
            },
          },
        },
        required: ['overallScore', 'checks'],
      },
    },
  });
  const latencyMs = Date.now() - start;

  const parsed = parseJsonSafe<{
    overallScore: number;
    checks: Array<{ type: string; status: string; message: string; suggestion?: string }>;
  }>(response.text);

  const result: CrosscheckResult = {
    overallScore: Math.max(0, Math.min(100, Math.round(parsed.overallScore ?? 80))),
    checks: (parsed.checks ?? []).map((c) => ({
      type:
        c.type === 'pk_profil_match' ||
        c.type === 'karakter_ku_alignment' ||
        c.type === 'tik_reflection'
          ? c.type
          : 'completeness',
      status: c.status === 'pass' || c.status === 'fail' ? c.status : 'warning',
      message: c.message,
      suggestion: c.suggestion && c.suggestion.trim().length > 0 ? c.suggestion : null,
    })),
    source: 'ai',
    checkedAt: new Date().toISOString(),
  };

  setCached(key, result, 300);
  void logAiUsage({
    formId: params.formId,
    tipe: 'crosscheck',
    inputHash: key,
    latencyMs,
    cached: false,
    createdAt: new Date().toISOString(),
  });

  return result;
}

export async function generateTikWithAi(params: {
  formId?: string;
  namaMateri: string;
  jalur: string;
  jenjangSasaran?: string[];
  deskripsiSingkat?: string;
  tujuanUmum?: string;
  kuIds: number[];
  karakterIds: number[];
  pkIds: number[];
  parameterPerRanah?: Record<string, string | undefined>;
}): Promise<{
  sikapSpiritual: string;
  sikapSosial: string;
  pengetahuan: string;
  keterampilan: string;
  cached: boolean;
}> {
  const key = hashKey('tik', params);
  const cached = getCached<{
    sikapSpiritual: string;
    sikapSosial: string;
    pengetahuan: string;
    keterampilan: string;
  }>(key);

  if (cached) {
    void logAiUsage({
      formId: params.formId,
      tipe: 'generate-tik',
      inputHash: key,
      latencyMs: 1,
      cached: true,
      createdAt: new Date().toISOString(),
    });
    return { ...cached, cached: true };
  }

  const ai = createAiClient();
  const kuSummary = KEMAMPUAN_UTAMA.filter((k) => params.kuIds.includes(k.id))
    .map((k) => `- ${k.nama}`)
    .join('\n');
  const karakterSummary = KARAKTER_KRISTUS.filter((k) => params.karakterIds.includes(k.id))
    .map((k) => `- ${k.nama}: ${k.definisi}`)
    .join('\n');
  const pkSummary = PERILAKU_KUNCI.filter((p) => params.pkIds.includes(p.id))
    .map((p) => `- ${p.deskripsi}`)
    .join('\n');
  const t2Indicators = getT2IndicatorsForSelection(params.pkIds, params.karakterIds)
    .slice(0, 10)
    .map((t) => `- [${t.tipe}] (${t.karakterNama}) ${t.t2.deskripsi}`)
    .join('\n');
  const paramMap = new Map(PARAMETER_PEMIMPIN.map((p) => [p.kode, p.nama]));
  const paramEntries = Object.entries(params.parameterPerRanah ?? {})
    .filter(([, v]) => Boolean(v))
    .map(([ranah, kode]) => `- ${ranah}: ${kode} (${paramMap.get(kode!) ?? kode})`)
    .join('\n');
  const extraCtx = [
    params.jenjangSasaran?.length ? `- Jenjang Sasaran: ${params.jenjangSasaran.join(', ')}` : '',
    params.deskripsiSingkat?.trim() ? `- Deskripsi Materi: ${params.deskripsiSingkat.trim()}` : '',
    params.tujuanUmum?.trim() ? `- Tujuan Umum: ${params.tujuanUmum.trim()}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Anda adalah penyusun kurikulum GPIB yang ahli merumuskan Tujuan Instruksional Khusus (TIK) berbasis PKUPPG III.
Materi: ${params.namaMateri || '-'} (Jalur: ${params.jalur || '-'})
${extraCtx ? `${extraCtx}\n` : ''}
Kemampuan Utama terpilih:
${kuSummary || '-'}

Karakter Kristus terpilih:
${karakterSummary || '-'}

Perilaku Kunci terpilih:
${pkSummary || '-'}
${t2Indicators ? `\nIndikator Perilaku Teramati (PK T2 — Matriks L/P):\n${t2Indicators}\n` : ''}${paramEntries ? `\nParameter Pemimpin Perubahan per Ranah:\n${paramEntries}\n` : ''}
Tugas: Rumuskan 4 TIK (masing-masing 1–2 kalimat yang jelas, operasional, mencerminkan indikator teramati PK T2 & Parameter terkait bila ada, maksimal 450 karakter) dalam bahasa Indonesia:
1. sikapSpiritual: wajib dimulai dengan "Menghayati..."
2. sikapSosial: wajib dimulai dengan "Melibatkan..."
3. pengetahuan: wajib dimulai dengan "Memahami..."
4. keterampilan: wajib dimulai dengan "Menyusun..." atau kata kerja operasional terukur lainnya.`;

  const start = Date.now();
  const response = await generateContentWithFallback(ai, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          sikapSpiritual: { type: Type.STRING },
          sikapSosial: { type: Type.STRING },
          pengetahuan: { type: Type.STRING },
          keterampilan: { type: Type.STRING },
        },
        required: ['sikapSpiritual', 'sikapSosial', 'pengetahuan', 'keterampilan'],
      },
    },
  });
  const latencyMs = Date.now() - start;

  const parsed = parseJsonSafe<{
    sikapSpiritual: string;
    sikapSosial: string;
    pengetahuan: string;
    keterampilan: string;
  }>(response.text);

  const sanitized = {
    sikapSpiritual: (parsed.sikapSpiritual ?? '').slice(0, 500),
    sikapSosial: (parsed.sikapSosial ?? '').slice(0, 500),
    pengetahuan: (parsed.pengetahuan ?? '').slice(0, 500),
    keterampilan: (parsed.keterampilan ?? '').slice(0, 500),
  };

  setCached(key, sanitized, 3600);
  void logAiUsage({
    formId: params.formId,
    tipe: 'generate-tik',
    inputHash: key,
    latencyMs,
    cached: false,
    createdAt: new Date().toISOString(),
  });

  return { ...sanitized, cached: false };
}

export interface Bagian0KelompokCSuggestion {
  deskripsiSingkat: string;
  tujuanUmum: string;
  konteksKebutuhan: string;
  hasilDiharapkan: string;
}

export async function suggestBagian0Context(params: {
  formId?: string;
  kode: string;
  namaMateri: string;
  jalur: 'Inti' | 'Kategorial' | 'Fungsional' | 'Area';
  status: string;
  jenjangSasaran?: string[];
  bypassCache?: boolean;
}): Promise<Bagian0KelompokCSuggestion & { cached: boolean }> {
  const key = hashKey('bagian0:kelompokC', {
    kode: params.kode.trim().toUpperCase(),
    namaMateri: params.namaMateri.trim().toLowerCase(),
    jalur: params.jalur,
    status: params.status,
    jenjangSasaran: params.jenjangSasaran ?? [],
  });

  if (!params.bypassCache) {
    const cached = getCached<Bagian0KelompokCSuggestion>(key);
    if (cached) {
      void logAiUsage({
        formId: params.formId,
        tipe: 'suggest-bagian0',
        inputHash: key,
        latencyMs: 1,
        cached: true,
        createdAt: new Date().toISOString(),
      });
      return { ...cached, cached: true };
    }
  }

  const ai = createAiClient();
  const modulRef = findModul(params.kode, params.namaMateri);
  const pertanyaanPokok = PERTANYAAN_POKOK_BY_JALUR[params.jalur] ?? '';

  const prompt = `Anda adalah penyusun kurikulum GPIB yang memahami PKUPPG III (2026–2046), Kerangka Berpikir Modul–Materi Bina, dan Kamus Kompetensi GPIB.

DATA MATERI:
- Kode: ${params.kode || '-'}
- Nama Materi: ${params.namaMateri}
- Jalur: ${params.jalur} (Pertanyaan pokok: ${pertanyaanPokok})
- Status: ${params.status}
${
  modulRef
    ? `
MODUL INDUK: ${modulRef.kode} — ${modulRef.namaModul}
DAFTAR MATERI DALAM MODUL INI:
${modulRef.materiContoh.map((m, i) => `  ${i + 1}. ${m}`).join('\n')}
- Jenjang sasaran modul: ${modulRef.jenjangSasaran.join(', ')}

PENTING: Materi "${params.namaMateri}" adalah SATU materi spesifik (bukan keseluruhan modul). Fokuskan deskripsi dan tujuan HANYA untuk materi "${params.namaMateri}".`
    : ''
}
${params.jenjangSasaran?.length ? `- Jenjang yang dipilih kelompok: ${params.jenjangSasaran.join(', ')}` : ''}

TUGAS:
Buatkan 4 rumusan untuk Bagian 0 Kelompok C (Deskripsi & Tujuan) dalam bahasa Indonesia formal-sederhana (masing-masing maksimal 500 karakter):
1. deskripsiSingkat: 2–3 kalimat menjelaskan APA ISI materi ini secara praktis untuk peserta lokakarya.
2. tujuanUmum: 1–2 kalimat menjelaskan APA YANG DICAPAI peserta setelah mengikuti materi (mulai dengan "Peserta mampu...").
3. konteksKebutuhan: 1–2 kalimat menjelaskan MENGAPA materi ini diperlukan sekarang (urgensi/masalah nyata di jemaat).
4. hasilDiharapkan: 1–2 kalimat menjelaskan PERUBAHAN NYATA yang tampak pada peserta setelah dibina.`;

  const start = Date.now();
  const response = await generateContentWithFallback(ai, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          deskripsiSingkat: { type: Type.STRING },
          tujuanUmum: { type: Type.STRING },
          konteksKebutuhan: { type: Type.STRING },
          hasilDiharapkan: { type: Type.STRING },
        },
        required: ['deskripsiSingkat', 'tujuanUmum', 'konteksKebutuhan', 'hasilDiharapkan'],
      },
    },
  });
  const latencyMs = Date.now() - start;

  const parsed = parseJsonSafe<Bagian0KelompokCSuggestion>(response.text);
  const sanitized: Bagian0KelompokCSuggestion = {
    deskripsiSingkat: (parsed.deskripsiSingkat ?? '').trim().slice(0, 500),
    tujuanUmum: (parsed.tujuanUmum ?? '').trim().slice(0, 500),
    konteksKebutuhan: (parsed.konteksKebutuhan ?? '').trim().slice(0, 500),
    hasilDiharapkan: (parsed.hasilDiharapkan ?? '').trim().slice(0, 500),
  };

  setCached(key, sanitized, 86400);
  void logAiUsage({
    formId: params.formId,
    tipe: 'suggest-bagian0',
    inputHash: key,
    latencyMs,
    cached: false,
    createdAt: new Date().toISOString(),
  });

  return { ...sanitized, cached: false };
}
