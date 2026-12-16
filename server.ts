import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { WebSocket, WebSocketServer } from 'ws';
import { z } from 'zod';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  MASTER_DATA,
  PERILAKU_KUNCI,
  PROFIL_PEMIMPIN,
} from './src/data/master-data.ts';
import { buildExportPayload } from './src/lib/form-logic.ts';
import { findModul } from './src/lib/modul-lookup.ts';
import {
  generateRecommendations,
  generateTikWithAi,
  runAiCrosscheck,
  suggestBagian0Context,
} from './src/server/gemini-service.ts';
import {
  createForm,
  deleteForm,
  getFormById,
  getStorageMode,
  listForms,
  saveForm,
} from './src/server/store.ts';
import type { WorkshopForm } from './src/types/form.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Simple in-memory IP rate limiter with bounded memory (prunes expired buckets)
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_RATE_BUCKETS = 5000;

function pruneRateBuckets(now = Date.now()) {
  for (const [key, bucket] of rateBuckets) {
    if (bucket.resetAt <= now) rateBuckets.delete(key);
  }
}

const ratePruneTimer = setInterval(() => pruneRateBuckets(), 5 * 60_000);
ratePruneTimer.unref?.();

function rateLimit(limitPerMin: number) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = `${req.ip || 'local'}:${limitPerMin}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      if (rateBuckets.size >= MAX_RATE_BUCKETS) pruneRateBuckets(now);
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= limitPerMin) {
      return res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message: 'Terlalu banyak permintaan. Silakan tunggu sebentar.',
        },
      });
    }
    bucket.count += 1;
    next();
  };
}

function ok(res: express.Response, data: unknown, status = 200) {
  return res.status(status).json({
    success: true,
    data,
    meta: { timestamp: new Date().toISOString() },
  });
}

function fail(
  res: express.Response,
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  return res.status(status).json({
    success: false,
    error: { code, message, details },
  });
}

// WebSocket room manager for multi-user real-time collaboration
const rooms = new Map<string, Set<WebSocket>>();

function broadcastToRoom(formId: string, payload: Record<string, unknown>, exclude?: WebSocket) {
  const members = rooms.get(formId);
  if (!members) return;
  const serialized = JSON.stringify(payload);
  for (const ws of members) {
    if (ws !== exclude && ws.readyState === WebSocket.OPEN) {
      ws.send(serialized);
    }
  }
}

function broadcastPresence(formId: string) {
  const members = rooms.get(formId);
  const count = members ? members.size : 0;
  broadcastToRoom(formId, {
    event: 'presence',
    formId,
    activeUsers: count,
    timestamp: new Date().toISOString(),
  });
}

const createFormSchema = z.object({
  kode: z.string().max(20).optional(),
  namaMateri: z.string().max(255).optional(),
  jalur: z.enum(['Inti', 'Kategorial', 'Fungsional', 'Area']).optional(),
  status: z.enum(['Perelevansian', 'Baru', 'Dihapus']).optional(),
  alasanHapus: z.string().max(1000).optional(),
  anggotaTim: z
    .array(z.object({ nama: z.string().max(120), jemaat: z.string().max(120) }))
    .max(10)
    .optional(),
});

const aiRecItemSchema = z.object({
  rank: z.number().int().min(1).max(10),
  id: z.number().int().positive(),
  score: z.number().min(0).max(100),
  reason: z.string().max(1000),
  nama: z.string().optional(),
  profilId: z.number().int().optional(),
  profilNama: z.string().optional(),
});

const updateFormSchema = createFormSchema.extend({
  jenjangSasaran: z.array(z.string().max(100)).optional(),
  profilPeserta: z.string().max(300).optional(),
  estimasiPeserta: z.number().int().min(1).max(500).nullable().optional(),
  deskripsiSingkat: z.string().max(500).optional(),
  tujuanUmum: z.string().max(500).optional(),
  konteksKebutuhan: z.string().max(500).optional(),
  hasilDiharapkan: z.string().max(500).optional(),
  sumberRujukan: z.array(z.string().max(50)).optional(),
  kodeKatalog2021: z.string().max(50).optional(),
  mandat: z.string().max(255).optional(),
  gelombang: z.enum(['Gel. 1', 'Gel. 2', 'Penyelarasan', '']).optional(),
  outputGelombang: z.enum(['Silabus ringkas', 'Modul lengkap', '']).optional(),
  rumahTerlibat: z.array(z.string().max(100)).optional(),
  bentukKegiatan: z.array(z.string().max(100)).optional(),
  durasi: z.string().max(100).optional(),
  limaArea: z.array(z.string().max(50)).optional(),
  tanggalPengisian: z.string().max(30).optional(),
  sesiLokakarya: z.enum(['Hari ke-1', 'Hari ke-2', 'Hari ke-3', '']).optional(),
  parameterTerkait: z.array(z.string().max(20)).optional(),
  step1: z
    .object({
      kuId1: z.number().int().positive().nullable(),
      kuId2: z.number().int().positive().nullable(),
      kuId3: z.number().int().positive().nullable(),
      aiScore: z.array(aiRecItemSchema).optional(),
    })
    .partial()
    .optional(),
  step2: z
    .object({
      karakterId1: z.number().int().positive().nullable(),
      karakterId2: z.number().int().positive().nullable(),
      karakterId3: z.number().int().positive().nullable(),
      aiScore: z.array(aiRecItemSchema).optional(),
    })
    .partial()
    .optional(),
  step3: z
    .object({
      pkId1: z.number().int().positive().nullable(),
      pkId2: z.number().int().positive().nullable(),
      pkId3: z.number().int().positive().nullable(),
      aiScore: z.array(aiRecItemSchema).optional(),
    })
    .partial()
    .optional(),
  step4: z
    .object({
      sikapSpiritual: z.string().max(500),
      sikapSosial: z.string().max(500),
      pengetahuan: z.string().max(500),
      keterampilan: z.string().max(500),
      aiGenerated: z.boolean(),
      parameterPerRanah: z
        .object({
          sikapSpiritual: z.string().max(20).optional(),
          sikapSosial: z.string().max(20).optional(),
          pengetahuan: z.string().max(20).optional(),
          keterampilan: z.string().max(20).optional(),
        })
        .optional(),
    })
    .partial()
    .optional(),
  step5: z
    .object({
      timPenulis: z
        .array(
          z.object({
            peran: z.enum(['teologis', 'konteks', 'pembelajaran']),
            nama: z.string().max(120),
            asal: z.string().max(120),
          })
        )
        .max(10),
      narasumber: z.object({
        keahlian: z.string().max(200),
        nama: z.string().max(120),
        asal: z.string().max(120),
      }),
      checklist: z.object({
        ketigaPeranTerisi: z.boolean(),
        campuranGender: z.boolean(),
        generasiMuda: z.boolean(),
        lintasJemaat: z.boolean(),
        tenagaIntern: z.boolean(),
      }),
      status: z.enum(['draft', 'submitted']),
      submittedAt: z.string().nullable(),
    })
    .partial()
    .optional(),
  lastCrosscheck: z
    .object({
      overallScore: z.number().min(0).max(100),
      checks: z.array(
        z.object({
          type: z.enum(['pk_profil_match', 'karakter_ku_alignment', 'tik_reflection', 'completeness']),
          status: z.enum(['pass', 'warning', 'fail']),
          message: z.string(),
          suggestion: z.string().nullable(),
        })
      ),
      source: z.enum(['ai', 'structural']),
      checkedAt: z.string(),
    })
    .nullable()
    .optional(),
});

export function createApiApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));

  // Sensible baseline headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Lightweight gzip compression for JSON/text payloads (no extra dependency).
  app.use((req, res, next) => {
    const acceptEncoding = req.headers['accept-encoding'];
    if (
      req.method === 'HEAD' ||
      typeof acceptEncoding !== 'string' ||
      !acceptEncoding.includes('gzip')
    ) {
      return next();
    }
    const originalSend = res.send.bind(res);
    res.send = function sendCompressed(body?: unknown) {
      if (res.getHeader('Content-Encoding') || body == null) {
        return originalSend(body);
      }
      const isBuffer = Buffer.isBuffer(body);
      const isString = typeof body === 'string';
      if (!isBuffer && !isString) return originalSend(body);
      const raw = isBuffer ? body : Buffer.from(body);
      if (raw.length < 1024) return originalSend(body);
      zlib.gzip(raw, { level: 6 }, (err, zipped) => {
        if (err) {
          originalSend(body);
          return;
        }
        res.removeHeader('Content-Length');
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(zipped.length));
        originalSend(zipped);
      });
      return res;
    } as typeof res.send;
    next();
  });

  // Health & storage mode endpoint
  app.get('/api/health', async (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const storageMode = await getStorageMode();
    return ok(res, {
      status: 'ok',
      storageMode,
      supabaseConfigured: Boolean(process.env.SUPABASE_URL),
    });
  });

  // ============================================
  // MASTER DATA ROUTES
  // ============================================
  const setMasterCache = (res: express.Response) => {
    res.setHeader(
      'Cache-Control',
      'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800'
    );
  };
  app.get('/api/master/all', rateLimit(500), (_req, res) => {
    setMasterCache(res);
    return ok(res, MASTER_DATA);
  });
  app.get('/api/master/profil', rateLimit(500), (_req, res) => {
    setMasterCache(res);
    return ok(res, PROFIL_PEMIMPIN);
  });
  app.get('/api/master/karakter', rateLimit(500), (_req, res) => {
    setMasterCache(res);
    return ok(res, KARAKTER_KRISTUS);
  });
  app.get('/api/master/kemampuan-utama', rateLimit(500), (req, res) => {
    setMasterCache(res);
    const profilId = Number(req.query.profilId);
    const items = profilId
      ? KEMAMPUAN_UTAMA.filter((ku) => ku.profilId === profilId)
      : KEMAMPUAN_UTAMA;
    return ok(res, items);
  });
  app.get('/api/master/perilaku-kunci', rateLimit(500), (req, res) => {
    setMasterCache(res);
    const profilId = Number(req.query.profilId);
    const items = profilId
      ? PERILAKU_KUNCI.filter((pk) => pk.profilId === profilId)
      : PERILAKU_KUNCI;
    return ok(res, items);
  });

  // ============================================
  // FORM CRUD ROUTES
  // ============================================
  app.get('/api/form', rateLimit(120), async (_req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    try {
      const forms = await listForms();
      return ok(res, forms);
    } catch (error) {
      console.error('Error listing forms:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal memuat daftar form.');
    }
  });

  app.post('/api/form', rateLimit(100), async (req, res) => {
    try {
      const parsed = createFormSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_ERROR', 'Data form tidak valid.', parsed.error.issues);
      }
      const created = await createForm(parsed.data);
      return ok(res, created, 201);
    } catch (error) {
      console.error('Error creating form:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal membuat form baru.');
    }
  });

  app.get('/api/form/:formId', rateLimit(120), async (req, res) => {
    res.setHeader('Cache-Control', 'no-cache');
    try {
      const form = await getFormById(req.params.formId);
      if (!form) {
        return fail(res, 404, 'NOT_FOUND', 'Form tidak ditemukan.');
      }
      return ok(res, form);
    } catch (error) {
      console.error('Error loading form:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal memuat form.');
    }
  });

  app.put('/api/form/:formId', rateLimit(120), async (req, res) => {
    try {
      const formId = req.params.formId;
      const clientId = String(req.headers['x-client-id'] || '');
      const parsed = updateFormSchema.safeParse(req.body);
      if (!parsed.success) {
        return fail(
          res,
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Payload pembaruan form tidak valid.',
          parsed.error.issues
        );
      }
      const patch = parsed.data as Partial<WorkshopForm>;
      const updated = await saveForm(formId, patch);
      if (!updated) {
        return fail(res, 404, 'NOT_FOUND', 'Form tidak ditemukan.');
      }
      broadcastToRoom(formId, {
        event: 'form_updated',
        formId,
        data: updated,
        changedBy: clientId || 'collaborator',
        timestamp: updated.updatedAt,
      });
      return ok(res, updated);
    } catch (error) {
      console.error('Error updating form:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal menyimpan perubahan form.');
    }
  });

  app.delete('/api/form/:formId', rateLimit(60), async (req, res) => {
    try {
      const removed = await deleteForm(req.params.formId);
      if (!removed) {
        return fail(res, 404, 'NOT_FOUND', 'Form tidak ditemukan.');
      }
      return ok(res, { deleted: true, id: req.params.formId });
    } catch (error) {
      console.error('Error deleting form:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal menghapus form.');
    }
  });

  // ============================================
  // AI ENDPOINTS (Gemini 4 Hydrogen via @google/genai)
  // ============================================
  app.post('/api/ai/recommend', rateLimit(30), async (req, res) => {
    try {
      const schema = z.object({
        step: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        formId: z.string().optional(),
        context: z.object({
          kodeMateri: z.string().optional(),
          namaMateri: z.string().optional(),
          jalur: z.string().optional(),
          kuIds: z.array(z.number()).optional(),
          profilIds: z.array(z.number()).optional(),
          karakterIds: z.array(z.number()).optional(),
          jenjangSasaran: z.array(z.string()).optional(),
          profilPeserta: z.string().max(300).optional(),
          deskripsiSingkat: z.string().max(500).optional(),
          tujuanUmum: z.string().max(500).optional(),
          konteksKebutuhan: z.string().max(500).optional(),
          hasilDiharapkan: z.string().max(500).optional(),
        }),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_ERROR', 'Parameter rekomendasi AI tidak valid.', parsed.error.issues);
      }
      const data = await generateRecommendations(parsed.data);
      return ok(res, data);
    } catch (error: any) {
      console.error('Gemini recommend error:', error);
      const status = error?.status === 429 ? 429 : 502;
      return fail(
        res,
        status,
        status === 429 ? 'AI_RATE_LIMIT' : 'AI_ERROR',
        error?.message || 'Layanan AI Gemini sedang tidak tersedia. Anda tetap dapat memilih secara manual.'
      );
    }
  });

  app.post('/api/ai/crosscheck', rateLimit(30), async (req, res) => {
    try {
      const schema = z.object({
        formId: z.string().optional(),
        namaMateri: z.string().default(''),
        jalur: z.string().default(''),
        deskripsiSingkat: z.string().max(500).optional(),
        tujuanUmum: z.string().max(500).optional(),
        kuIds: z.array(z.number()).default([]),
        karakterIds: z.array(z.number()).default([]),
        pkIds: z.array(z.number()).default([]),
        step4: z.object({
          sikapSpiritual: z.string().default(''),
          sikapSosial: z.string().default(''),
          pengetahuan: z.string().default(''),
          keterampilan: z.string().default(''),
          parameterPerRanah: z.record(z.string(), z.string().optional()).optional(),
        }),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return fail(res, 400, 'VALIDATION_ERROR', 'Payload crosscheck tidak valid.');
      }
      const result = await runAiCrosscheck(parsed.data);
      return ok(res, result);
    } catch (error: any) {
      console.error('Gemini crosscheck error:', error);
      const status = error?.status === 429 ? 429 : 502;
      return fail(
        res,
        status,
        status === 429 ? 'AI_RATE_LIMIT' : 'AI_ERROR',
        error?.message || 'Crosscheck AI sedang tidak tersedia. Gunakan hasil validasi struktural.'
      );
    }
  });

  app.post('/api/ai/generate-tik', rateLimit(20), async (req, res) => {
    try {
      const schema = z.object({
        formId: z.string().optional(),
        namaMateri: z.string().default(''),
        jalur: z.string().default(''),
        jenjangSasaran: z.array(z.string()).optional(),
        deskripsiSingkat: z.string().max(500).optional(),
        tujuanUmum: z.string().max(500).optional(),
        kuIds: z.array(z.number()).min(1, 'Pilih minimal 1 Kemampuan Utama terlebih dahulu.'),
        karakterIds: z.array(z.number()).default([]),
        pkIds: z.array(z.number()).default([]),
        parameterPerRanah: z.record(z.string(), z.string().optional()).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return fail(
          res,
          400,
          'VALIDATION_ERROR',
          parsed.error.issues[0]?.message || 'Lengkapi Langkah 1–3 sebelum generate TIK.'
        );
      }
      const result = await generateTikWithAi(parsed.data);
      return ok(res, result);
    } catch (error: any) {
      console.error('Gemini generate-tik error:', error);
      const status = error?.status === 429 ? 429 : 502;
      return fail(
        res,
        status,
        status === 429 ? 'AI_RATE_LIMIT' : 'AI_ERROR',
        error?.message || 'Generate TIK AI gagal. Anda tetap dapat merumuskan TIK secara manual.'
      );
    }
  });

  app.post('/api/ai/suggest-bagian0', rateLimit(30), async (req, res) => {
    const schema = z.object({
      formId: z.string().optional(),
      kode: z.string().default(''),
      namaMateri: z.string().min(1, 'Isi Nama Materi terlebih dahulu.'),
      jalur: z.enum(['Inti', 'Kategorial', 'Fungsional', 'Area']),
      status: z.string().default('Perelevansian'),
      jenjangSasaran: z.array(z.string()).optional(),
      mode: z.enum(['all', 'C']).default('all'),
      bypassCache: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        parsed.error.issues[0]?.message || 'Parameter saran Bagian 0 tidak valid.'
      );
    }

    const { formId, kode, namaMateri, jalur, status, jenjangSasaran, mode, bypassCache } =
      parsed.data;
    const modulRef = findModul(kode, namaMateri);

    const kelompokB = modulRef
      ? {
          jenjangSasaran: modulRef.jenjangSasaran,
          profilPeserta: null,
          estimasiPeserta: null,
          sumber: 'lookup' as const,
        }
      : null;

    const kelompokD = modulRef
      ? {
          sumberRujukan: modulRef.sumberRujukan,
          mandat: modulRef.mandat,
          gelombang: modulRef.gelombang,
          outputGelombang: modulRef.outputGelombang,
          kodeKatalog2021: null,
          sumber: 'lookup' as const,
        }
      : null;

    const kelompokE = modulRef
      ? {
          rumahTerlibat: modulRef.rumahUtama,
          bentukKegiatan: modulRef.bentukKegiatan,
          limaArea: modulRef.limaArea,
          durasi: `${Math.max(1, Math.ceil(modulRef.materiContoh.length / 4))} sesi @ 90 menit`,
          sumber: 'lookup' as const,
        }
      : null;

    let kelompokC: Awaited<ReturnType<typeof suggestBagian0Context>> | null = null;
    let kelompokCError: string | null = null;

    try {
      kelompokC = await suggestBagian0Context({
        formId,
        kode,
        namaMateri,
        jalur,
        status,
        jenjangSasaran,
        bypassCache,
      });
    } catch (error: any) {
      console.error('Gemini suggest-bagian0 error:', error);
      const code = error?.status;
      const msg = error instanceof Error ? error.message : String(error ?? '');
      const isAuthErr = code === 401 || code === 403 || /401|UNAUTHENTICATED|API key not valid/i.test(msg);
      kelompokCError =
        code === 429
          ? 'Batas permintaan AI tercapai (429). Silakan coba lagi sebentar.'
          : isAuthErr
          ? 'Konfigurasi API Key AI pada server tidak valid (401). Hubungi admin.'
          : 'AI sedang sibuk atau tidak tersedia (503). Silakan coba lagi nanti.';
    }

    return ok(res, {
      modulMatched: modulRef ? { kode: modulRef.kode, namaModul: modulRef.namaModul } : null,
      kelompokB: mode === 'all' ? kelompokB : null,
      kelompokC,
      kelompokCError,
      kelompokD: mode === 'all' ? kelompokD : null,
      kelompokE: mode === 'all' ? kelompokE : null,
      partialSuccess: Boolean(kelompokCError),
    });
  });

  // ============================================
  // EXPORT JSON ROUTE
  // ============================================
  app.get('/api/export/json/:formId', rateLimit(30), async (req, res) => {
    try {
      const form = await getFormById(req.params.formId);
      if (!form) {
        return fail(res, 404, 'NOT_FOUND', 'Form tidak ditemukan.');
      }
      const payload = buildExportPayload(form);
      const safeName = `${form.kode || 'form'}-${form.namaMateri || 'materi'}`
        .replace(/[^a-zA-Z0-9-_]+/g, '-')
        .slice(0, 60);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="form-${safeName}.json"`);
      return res.send(JSON.stringify(payload, null, 2));
    } catch (error) {
      console.error('Error exporting JSON:', error);
      return fail(res, 500, 'INTERNAL_ERROR', 'Gagal mengekspor JSON.');
    }
  });

  return app;
}

async function startServer() {
  const app = createApiApp();

  // ============================================
  // FRONTEND (Vite dev middleware or built dist/)
  // ============================================
  const httpServer = http.createServer(app);

  // Attach WebSocket server on /ws for real-time collaboration
  const wss = new WebSocketServer({ server: httpServer, path: '/ws', maxPayload: 64 * 1024 });
  const aliveSockets = new WeakSet<WebSocket>();

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/ws', `http://${req.headers.host || 'localhost'}`);
    const formId = url.searchParams.get('formId');
    if (!formId) {
      ws.close();
      return;
    }
    aliveSockets.add(ws);
    ws.on('pong', () => aliveSockets.add(ws));
    if (!rooms.has(formId)) {
      rooms.set(formId, new Set());
    }
    rooms.get(formId)!.add(ws);
    broadcastPresence(formId);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg.event === 'ping') {
          ws.send(JSON.stringify({ event: 'pong' }));
          return;
        }
        if (msg.event === 'typing' && typeof msg.field === 'string') {
          broadcastToRoom(
            formId,
            {
              event: 'typing',
              formId,
              field: msg.field,
              userName: msg.userName || 'Anggota Kelompok',
              timestamp: new Date().toISOString(),
            },
            ws
          );
        }
      } catch {
        // ignore malformed frames
      }
    });

    ws.on('error', () => {
      try {
        ws.terminate();
      } catch {
        // ignore
      }
    });

    ws.on('close', () => {
      const set = rooms.get(formId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          rooms.delete(formId);
        } else {
          broadcastPresence(formId);
        }
      }
    });
  });

  // Heartbeat: terminate dead connections so rooms/presence stay accurate.
  const wsHeartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!aliveSockets.has(ws)) {
        ws.terminate();
        continue;
      }
      aliveSockets.delete(ws);
      try {
        ws.ping();
      } catch {
        ws.terminate();
      }
    }
  }, 30_000);
  wsHeartbeat.unref?.();
  wss.on('close', () => clearInterval(wsHeartbeat));

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          const normalized = filePath.split(path.sep).join('/');
          if (normalized.includes('/assets/')) {
            // Vite emits content-hashed filenames → safe to cache forever.
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\/(sw|registerSW)\.js$/.test(normalized) || normalized.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Modul Bina GPIB server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
