# AI Integration Guide
## Google Gemini untuk Form Modul-Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026

---

## 1. Gambaran Umum

Aplikasi menggunakan Google Gemini AI untuk tiga fungsi utama:

| Fungsi | Model | Trigger | Latency Target |
|--------|-------|---------|----------------|
| **Recommendation** | Gemini 1.5 Pro | Saat buka Langkah 1/2/3 | < 3s |
| **Crosscheck** | Gemini 1.5 Flash | Saat klik "Selanjutnya" | < 2s |
| **Generate TIK** | Gemini 1.5 Pro | Saat klik "Generate dengan AI" | < 3s |

---

## 2. Setup Gemini

### 2.1 Environment Variable
```env
GEMINI_API_KEY=AIzaSy...
GEMINI_MODEL_PRO=gemini-1.5-pro
GEMINI_MODEL_FLASH=gemini-1.5-flash
```

### 2.2 Client Initialization
```typescript
// src/lib/ai/gemini.ts
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export const geminiPro = genAI.getGenerativeModel({
  model: process.env.GEMINI_MODEL_PRO!,
  generationConfig: {
    temperature: 0.3,
    topP: 0.8,
    maxOutputTokens: 2048,
  },
});

export const geminiFlash = genAI.getGenerativeModel({
  model: process.env.GEMINI_MODEL_FLASH!,
  generationConfig: {
    temperature: 0.2,
    topP: 0.8,
    maxOutputTokens: 1024,
  },
});
```

---

## 3. Prompt Engineering

### 3.1 Prompt: Recommend Langkah 1 (KU)

```typescript
// src/lib/ai/prompts/recommend.ts

export const RECOMMEND_KU_PROMPT = `
Anda adalah ahli teologi dan kepemimpinan gereja yang memahami PKUPPG III GPIB.

Konteks:
- Kode materi: {{kodeMateri}}
- Nama materi: {{namaMateri}}
- Jalur: {{jalur}}
- Deskripsi materi: {{deskripsiMateri}}

Tugas:
Dari 14 Kemampuan Utama berikut, pilih 3 yang PALING RELEVAN dengan materi ini.
Urutkan berdasarkan skor kesesuaian (0-100).

Daftar Kemampuan Utama:
{{#each kemampuanUtama}}
- ID {{this.id}} (Profil {{this.profilId}}: {{this.profilNama}}): {{this.nama}}
{{/each}}

Instruksi:
1. Analisis konteks materi dan jalur
2. Pilih 3 KU yang paling mencerminkan kompetensi yang perlu dibentuk
3. Berikan skor 0-100 untuk setiap pilihan
4. Berikan alasan singkat (1-2 kalimat) dalam bahasa Indonesia

Format output (JSON strict, tanpa markdown):
{
  "recommendations": [
    {
      "rank": 1,
      "id": <number>,
      "score": <number 0-100>,
      "reason": "<string>"
    }
  ]
}
`;
```

### 3.2 Prompt: Recommend Langkah 2 (Karakter)

```typescript
export const RECOMMEND_KARAKTER_PROMPT = `
Anda adalah ahli spiritualitas Kristen yang memahami Kamus Kompetensi GPIB.

Konteks:
- Materi: {{namaMateri}}
- Kemampuan Utama yang dipilih:
{{#each kuList}}
  - {{this.nama}} (Profil: {{this.profilNama}})
{{/each}}

Tugas:
Dari 35 Karakter Kristus berikut, pilih 3 yang PALING MENDUKUNG tumbuhnya Kemampuan Utama di atas.

Daftar Karakter Kristus:
{{#each karakterList}}
- ID {{this.id}}: {{this.nama}} - {{this.definisi}}
{{/each}}

Instruksi:
1. Analisis hubungan antara Karakter Kristus dan KU yang dipilih
2. Pilih 3 karakter yang paling sinergis
3. Berikan skor 0-100 dan alasan singkat

Format output (JSON strict):
{
  "recommendations": [
    {
      "rank": 1,
      "id": <number>,
      "score": <number>,
      "reason": "<string>"
    }
  ]
}
`;
```

### 3.3 Prompt: Recommend Langkah 3 (PK)

```typescript
export const RECOMMEND_PK_PROMPT = `
Anda adalah ahli pembentukan kompetensi pemimpin GPIB.

Konteks:
- Materi: {{namaMateri}}
- Profil yang dipilih: {{profilList}}
- KU yang dipilih: {{kuList}}
- Karakter yang dipilih: {{karakterList}}

Tugas:
Dari Perilaku Kunci berikut (hanya dari profil yang dipilih, sudah dihitung keterhubungannya terhadap Karakter Kristus lewat matriks resmi T1↔T2: L=Langsung, P=Penunjang), pilih 3 yang PALING NYATA terlihat setelah peserta mengikuti materi. Prioritaskan yang memiliki tautan L (Langsung) tinggi.

Daftar Perilaku Kunci (filtered by profil + skor matriks L/P):
{{#each pkList}}
- ID {{this.id}} (Profil {{this.profilId}}, Matriks: {{this.directCount}} L, {{this.supportCount}} P): {{this.deskripsi}}
{{/each}}

Instruksi:
1. Pilih PK yang paling observable dan measurable
2. Pastikan PK berasal dari profil yang dipilih
3. Berikan skor 0-100 dan alasan singkat

Format output (JSON strict):
{
  "recommendations": [
    {
      "rank": 1,
      "id": <number>,
      "score": <number>,
      "reason": "<string>"
    }
  ]
}
`;
```

### 3.4 Prompt: Crosscheck

```typescript
export const CROSSCHECK_PROMPT = `
Anda adalah auditor konsistensi kurikulum GPIB.

Data Form:
- Langkah 1 (KU): {{step1}}
- Langkah 2 (Karakter): {{step2}}
- Langkah 3 (PK): {{step3}}
- Langkah 4 (TIK): {{step4}}

Tugas:
Validasi konsistensi antar-langkah dengan memeriksa:

1. **PK-Profil Match**: Apakah semua PK berasal dari profil yang dipilih di Langkah 1?
2. **Karakter-KU & Matriks L/P/T Alignment**: Apakah Karakter Kristus mendukung KU yang dipilih dan memiliki tautan L (Langsung) / P (Penunjang) ke PK di Langkah 3?
3. **TIK Reflection**: Apakah TIK mencerminkan semua pilihan Langkah 1-3?

Format output (JSON strict):
{
  "overallScore": <number 0-100>,
  "checks": [
    {
      "type": "pk_profil_match",
      "status": "pass|warning|fail",
      "message": "<string>",
      "suggestion": "<string|null>"
    }
  ]
}
`;
```

### 3.5 Prompt: Generate TIK

```typescript
export const GENERATE_TIK_PROMPT = `
Anda adalah penyusun kurikulum GPIB yang ahli merumuskan Tujuan Instruksional Khusus (TIK).

Data:
- KU terpilih: {{kuList}}
- Karakter terpilih: {{karakterList}}
- PK terpilih: {{pkList}}

Tugas:
Buatkan 4 TIK (satu per dimensi) dengan aturan:

1. **Sikap Spiritual**: mulai dengan "Menghayati..." (1-2 kalimat)
2. **Sikap Sosial**: mulai dengan "Melibatkan..." (1-2 kalimat)
3. **Pengetahuan**: mulai dengan "Memahami..." (1-2 kalimat)
4. **Keterampilan**: mulai dengan "Menyusun..." atau kata kerja operasional lain (1-2 kalimat)

Instruksi:
- Gunakan bahasa Indonesia yang jelas dan sederhana
- Pastikan setiap TIK mencerminkan pilihan Langkah 1-3
- Maksimum 500 karakter per TIK

Format output (JSON strict):
{
  "sikapSpiritual": "<string>",
  "sikapSosial": "<string>",
  "pengetahuan": "<string>",
  "keterampilan": "<string>"
}
`;
```

---

## 4. Implementasi API

### 4.1 Endpoint Recommend

```typescript
// src/app/api/ai/recommend/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { geminiPro } from '@/lib/ai/gemini';
import { RECOMMEND_KU_PROMPT } from '@/lib/ai/prompts/recommend';
import { db } from '@/lib/db';
import { kemampuanUtama, profilPemimpin } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { cacheGet, cacheSet } from '@/lib/ai/cache';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { step, context } = body;

  // Validate
  if (!step || !context) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: 'Missing step or context' } },
      { status: 400 }
    );
  }

  // Check cache
  const cacheKey = `rec:step${step}:${JSON.stringify(context)}`;
  const cached = await cacheGet(cacheKey);
  if (cached) {
    return NextResponse.json({ success: true, data: { ...cached, cached: true } });
  }

  // Fetch master data
  const kuList = await db
    .select()
    .from(kemampuanUtama)
    .innerJoin(profilPemimpin, eq(kemampuanUtama.profilId, profilPemimpin.id));

  // Build prompt
  const prompt = RECOMMEND_KU_PROMPT
    .replace('{{kodeMateri}}', context.kodeMateri)
    .replace('{{namaMateri}}', context.namaMateri)
    .replace('{{jalur}}', context.jalur)
    .replace('{{deskripsiMateri}}', context.deskripsiMateri || '-')
    .replace('{{#each kemampuanUtama}}...', formatKuList(kuList));

  // Call Gemini
  const startTime = Date.now();
  const result = await geminiPro.generateContent(prompt);
  const latencyMs = Date.now() - startTime;

  // Parse response
  const responseText = result.response.text();
  const parsed = JSON.parse(responseText);

  // Cache
  await cacheSet(cacheKey, parsed, 86400); // 24 hours

  // Log
  await logAiUsage({
    tipe: 'recommend',
    latencyMs,
    cached: false,
  });

  return NextResponse.json({
    success: true,
    data: {
      recommendations: parsed.recommendations,
      cached: false,
      latencyMs,
    },
  });
}
```

### 4.2 Endpoint Crosscheck

```typescript
// src/app/api/ai/crosscheck/route.ts
import { geminiFlash } from '@/lib/ai/gemini';
import { CROSSCHECK_PROMPT } from '@/lib/ai/prompts/recommend';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { step1, step2, step3, step4 } = body;

  const prompt = CROSSCHECK_PROMPT
    .replace('{{step1}}', JSON.stringify(step1))
    .replace('{{step2}}', JSON.stringify(step2))
    .replace('{{step3}}', JSON.stringify(step3))
    .replace('{{step4}}', JSON.stringify(step4));

  const result = await geminiFlash.generateContent(prompt);
  const parsed = JSON.parse(result.response.text());

  return NextResponse.json({ success: true, data: parsed });
}
```

### 4.3 Endpoint Generate TIK

```typescript
// src/app/api/ai/generate-tik/route.ts
import { geminiPro } from '@/lib/ai/gemini';
import { GENERATE_TIK_PROMPT } from '@/lib/ai/prompts/recommend';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { step1, step2, step3 } = body;

  const prompt = GENERATE_TIK_PROMPT
    .replace('{{kuList}}', JSON.stringify(step1))
    .replace('{{karakterList}}', JSON.stringify(step2))
    .replace('{{pkList}}', JSON.stringify(step3));

  const result = await geminiPro.generateContent(prompt);
  const parsed = JSON.parse(result.response.text());

  return NextResponse.json({ success: true, data: parsed });
}
```

---

## 5. Strategi Caching

```typescript
// src/lib/ai/cache.ts
import { db } from '@/lib/db';
import { aiUsageLogs } from '@/lib/db/schema';
import { createHash } from 'crypto';

// In-memory cache untuk MVP
const memoryCache = new Map<string, { data: any; expires: number }>();

export async function cacheGet(key: string): Promise<any | null> {
  const hash = createHash('sha256').update(key).digest('hex');
  const cached = memoryCache.get(hash);
  if (cached && cached.expires > Date.now()) {
    return cached.data;
  }
  return null;
}

export async function cacheSet(key: string, data: any, ttlSeconds: number) {
  const hash = createHash('sha256').update(key).digest('hex');
  memoryCache.set(hash, {
    data,
    expires: Date.now() + ttlSeconds * 1000,
  });
}
```

---

## 6. Penanganan Error

```typescript
// src/lib/ai/error-handler.ts
export function handleAiError(error: any) {
  if (error.status === 429) {
    return {
      code: 'AI_RATE_LIMIT',
      message: 'Quota AI terlampaui. Silakan coba lagi dalam beberapa saat.',
      fallback: 'manual',
    };
  }
  if (error.status === 400) {
    return {
      code: 'AI_INVALID_PROMPT',
      message: 'Prompt tidak valid. Silakan hubungi admin.',
      fallback: 'manual',
    };
  }
  return {
    code: 'AI_UNKNOWN_ERROR',
    message: 'Terjadi kesalahan pada AI. Silakan coba lagi.',
    fallback: 'manual',
  };
}
```

---

## 7. Monitoring & Cost

### 7.1 Estimasi Cost Gemini
| Fungsi | Model | Tokens/req | Cost/req | Est. harian (100 form) |
|--------|-------|------------|----------|------------------------|
| Recommend | 1.5 Pro | ~2000 | $0.003 | $0.30 |
| Crosscheck | 1.5 Flash | ~1500 | $0.0005 | $0.05 |
| Generate TIK | 1.5 Pro | ~1000 | $0.0015 | $0.15 |
| **Total** | | | | **$0.50/hari** |

### 7.2 Monitoring
- Log setiap request AI ke tabel `ai_usage_logs`
- Dashboard admin menampilkan:
  - Total request AI
  - Average latency
  - Cache hit rate
  - Cost estimate

---

## 8. Fallback Strategy

Jika AI gagal:
1. Tampilkan pesan error yang jelas
2. User tetap bisa memilih manual
3. Untuk Rekomendasi: tampilkan daftar acak (shuffled)
4. Untuk Generate TIK: tampilkan template kosong dengan panduan

```typescript
// Fallback untuk rekomendasi
export function fallbackRecommendations(masterData: any[], count: number = 3) {
  const shuffled = [...masterData].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count).map((item, idx) => ({
    rank: idx + 1,
    id: item.id,
    score: 50, // neutral score
    reason: 'Rekomendasi acak (AI tidak tersedia)',
  }));
}
```
```

---
