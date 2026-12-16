import fs from 'node:fs';
import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SEED_FORMS } from '../data/master-data.ts';
import { createBlankForm } from '../lib/form-logic.ts';
import type { WorkshopForm } from '../types/form.ts';

export interface AiUsageLogEntry {
  formId?: string;
  tipe: 'recommend' | 'crosscheck' | 'generate-tik' | 'suggest-bagian0';
  inputHash: string;
  latencyMs: number;
  cached: boolean;
  createdAt: string;
}

interface LocalDbShape {
  forms: WorkshopForm[];
  aiLogs: AiUsageLogEntry[];
}

const DATA_DIR = process.env.VERCEL
  ? path.resolve('/tmp', '.data')
  : path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'forms-store.json');

let supabaseClient: SupabaseClient | null = null;
let supabaseHealthCache: { healthy: boolean; checkedAt: number } | null = null;
const SUPABASE_HEALTH_OK_TTL_MS = 30_000;
const SUPABASE_HEALTH_FAIL_TTL_MS = 10_000;

function getSupabaseClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  if (!supabaseClient) {
    supabaseClient = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return supabaseClient;
}

async function isSupabaseAvailable(): Promise<boolean> {
  const client = getSupabaseClient();
  if (!client) return false;
  const now = Date.now();
  if (supabaseHealthCache) {
    const ttl = supabaseHealthCache.healthy
      ? SUPABASE_HEALTH_OK_TTL_MS
      : SUPABASE_HEALTH_FAIL_TTL_MS;
    if (now - supabaseHealthCache.checkedAt < ttl) {
      return supabaseHealthCache.healthy;
    }
  }
  // Cloud REST can spike past a tight timeout on cold connections (DNS/TLS);
  // allow 5s per attempt and retry once before falling back to local JSON,
  // which would silently diverge writes from the cloud database.
  const tryOnce = async (timeoutMs: number): Promise<boolean> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const { error } = await client
        .from('form_groups')
        .select('id')
        .limit(1)
        .abortSignal(controller.signal);
      return !error;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  };

  const healthy = (await tryOnce(5000)) || (await tryOnce(5000));
  supabaseHealthCache = { healthy, checkedAt: Date.now() };
  return supabaseHealthCache.healthy;
}

function readLocalDb(): LocalDbShape {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const initial: LocalDbShape = {
        forms: SEED_FORMS.map((f) => structuredClone(f)),
        aiLogs: [],
      };
      fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
      return initial;
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as LocalDbShape;
    if (!Array.isArray(parsed.forms)) {
      return { forms: SEED_FORMS.map((f) => structuredClone(f)), aiLogs: [] };
    }
    return parsed;
  } catch {
    return { forms: SEED_FORMS.map((f) => structuredClone(f)), aiLogs: [] };
  }
}

function writeLocalDb(db: LocalDbShape): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export async function getStorageMode(): Promise<'supabase' | 'local'> {
  return (await isSupabaseAvailable()) ? 'supabase' : 'local';
}

function mapSupabaseRowToForm(row: Record<string, any>): WorkshopForm {
  const s1 = Array.isArray(row.form_step1) ? row.form_step1[0] : row.form_step1;
  const s2 = Array.isArray(row.form_step2) ? row.form_step2[0] : row.form_step2;
  const s3 = Array.isArray(row.form_step3) ? row.form_step3[0] : row.form_step3;
  const s4 = Array.isArray(row.form_step4) ? row.form_step4[0] : row.form_step4;
  const s5 = Array.isArray(row.form_step5) ? row.form_step5[0] : row.form_step5;

  return createBlankForm({
    id: row.id,
    kode: row.kode ?? '',
    namaMateri: row.nama_materi ?? '',
    jalur: row.jalur ?? 'Inti',
    status: row.status ?? 'Perelevansian',
    alasanHapus: row.alasan_hapus ?? '',
    anggotaTim: Array.isArray(row.anggota_tim) && row.anggota_tim.length > 0
      ? row.anggota_tim
      : [{ nama: '', jemaat: '' }],
    jenjangSasaran: Array.isArray(row.jenjang_sasaran) ? row.jenjang_sasaran : [],
    profilPeserta: row.profil_peserta ?? '',
    estimasiPeserta: typeof row.estimasi_peserta === 'number' ? row.estimasi_peserta : null,
    deskripsiSingkat: row.deskripsi_singkat ?? '',
    tujuanUmum: row.tujuan_umum ?? '',
    konteksKebutuhan: row.konteks_kebutuhan ?? '',
    hasilDiharapkan: row.hasil_diharapkan ?? '',
    sumberRujukan: Array.isArray(row.sumber_rujukan) ? row.sumber_rujukan : [],
    kodeKatalog2021: row.kode_katalog_2021 ?? '',
    mandat: row.mandat ?? '',
    gelombang: row.gelombang ?? '',
    outputGelombang: row.output_gelombang ?? '',
    rumahTerlibat: Array.isArray(row.rumah_terlibat) ? row.rumah_terlibat : [],
    bentukKegiatan: Array.isArray(row.bentuk_kegiatan) ? row.bentuk_kegiatan : [],
    durasi: row.durasi ?? '',
    limaArea: Array.isArray(row.lima_area) ? row.lima_area : [],
    tanggalPengisian: row.tanggal_pengisian
      ? String(row.tanggal_pengisian).slice(0, 10)
      : '',
    sesiLokakarya: row.sesi_lokakarya ?? '',
    parameterTerkait: Array.isArray(row.parameter_terkait) ? row.parameter_terkait : [],
    step1: {
      kuId1: s1?.ku_id_1 ?? null,
      kuId2: s1?.ku_id_2 ?? null,
      kuId3: s1?.ku_id_3 ?? null,
      aiScore: s1?.ai_score ?? undefined,
    },
    step2: {
      karakterId1: s2?.karakter_id_1 ?? null,
      karakterId2: s2?.karakter_id_2 ?? null,
      karakterId3: s2?.karakter_id_3 ?? null,
      aiScore: s2?.ai_score ?? undefined,
    },
    step3: {
      pkId1: s3?.pk_id_1 ?? null,
      pkId2: s3?.pk_id_2 ?? null,
      pkId3: s3?.pk_id_3 ?? null,
      aiScore: s3?.ai_score ?? undefined,
    },
    step4: {
      sikapSpiritual: s4?.sikap_spiritual ?? '',
      sikapSosial: s4?.sikap_sosial ?? '',
      pengetahuan: s4?.pengetahuan ?? '',
      keterampilan: s4?.keterampilan ?? '',
      aiGenerated: Boolean(s4?.ai_generated),
      parameterPerRanah:
        s4?.parameter_per_ranah && typeof s4.parameter_per_ranah === 'object'
          ? s4.parameter_per_ranah
          : {},
    },
    step5: {
      timPenulis:
        Array.isArray(s5?.tim_penulis) && s5.tim_penulis.length > 0
          ? s5.tim_penulis
          : [
              { peran: 'teologis', nama: '', asal: '' },
              { peran: 'konteks', nama: '', asal: '' },
              { peran: 'pembelajaran', nama: '', asal: '' },
            ],
      narasumber: s5?.narasumber ?? { keahlian: '', nama: '', asal: '' },
      checklist: s5?.checklist ?? {
        ketigaPeranTerisi: false,
        campuranGender: false,
        generasiMuda: false,
        lintasJemaat: false,
        tenagaIntern: false,
      },
      status: s5?.status === 'submitted' ? 'submitted' : 'draft',
      submittedAt: s5?.submitted_at ?? null,
    },
    lastCrosscheck: row.last_crosscheck ?? null,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? new Date().toISOString(),
  });
}

export async function listForms(): Promise<WorkshopForm[]> {
  if (await isSupabaseAvailable()) {
    const client = getSupabaseClient()!;
    const { data, error } = await client
      .from('form_groups')
      .select(
        '*, form_step1(ku_id_1,ku_id_2,ku_id_3), form_step2(karakter_id_1,karakter_id_2,karakter_id_3), form_step3(pk_id_1,pk_id_2,pk_id_3), form_step4(*), form_step5(*)'
      )
      .order('updated_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map(mapSupabaseRowToForm);
    }
  }
  const db = readLocalDb();
  return [...db.forms].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export async function getFormById(id: string): Promise<WorkshopForm | null> {
  if (await isSupabaseAvailable()) {
    const client = getSupabaseClient()!;
    const { data, error } = await client
      .from('form_groups')
      .select('*, form_step1(*), form_step2(*), form_step3(*), form_step4(*), form_step5(*)')
      .eq('id', id)
      .maybeSingle();
    if (!error) {
      return data ? mapSupabaseRowToForm(data) : null;
    }
    console.error('Supabase getFormById failed, falling back to local store:', error.message);
  }
  const db = readLocalDb();
  return db.forms.find((f) => f.id === id) ?? null;
}

export async function createForm(payload?: Partial<WorkshopForm>): Promise<WorkshopForm> {
  const newForm = createBlankForm(payload);
  if (await isSupabaseAvailable()) {
    const client = getSupabaseClient()!;
    const { error } = await client.from('form_groups').insert({
      id: newForm.id,
      kode: newForm.kode || 'BARU',
      nama_materi: newForm.namaMateri || 'Materi Baru',
      jalur: newForm.jalur,
      status: newForm.status,
      alasan_hapus: newForm.alasanHapus || null,
      anggota_tim: newForm.anggotaTim,
      jenjang_sasaran: newForm.jenjangSasaran ?? [],
      profil_peserta: newForm.profilPeserta || null,
      estimasi_peserta: newForm.estimasiPeserta ?? null,
      deskripsi_singkat: newForm.deskripsiSingkat || null,
      tujuan_umum: newForm.tujuanUmum || null,
      konteks_kebutuhan: newForm.konteksKebutuhan || null,
      hasil_diharapkan: newForm.hasilDiharapkan || null,
      sumber_rujukan: newForm.sumberRujukan ?? [],
      kode_katalog_2021: newForm.kodeKatalog2021 || null,
      mandat: newForm.mandat || null,
      gelombang: newForm.gelombang || null,
      output_gelombang: newForm.outputGelombang || null,
      rumah_terlibat: newForm.rumahTerlibat ?? [],
      bentuk_kegiatan: newForm.bentukKegiatan ?? [],
      durasi: newForm.durasi || null,
      lima_area: newForm.limaArea ?? [],
      tanggal_pengisian: newForm.tanggalPengisian || null,
      sesi_lokakarya: newForm.sesiLokakarya || null,
    });
    if (!error) {
      const stepResults = await Promise.all([
        client.from('form_step1').upsert({ form_id: newForm.id }),
        client.from('form_step2').upsert({ form_id: newForm.id }),
        client.from('form_step3').upsert({ form_id: newForm.id }),
        client.from('form_step4').upsert({ form_id: newForm.id }),
        client.from('form_step5').upsert({
          form_id: newForm.id,
          tim_penulis: newForm.step5.timPenulis,
          narasumber: newForm.step5.narasumber,
          checklist: newForm.step5.checklist,
          status: newForm.step5.status,
        }),
      ]);
      const stepError = stepResults.find((result) => result.error)?.error;
      if (stepError) {
        console.error('Supabase createForm step rows failed:', stepError.message);
      }
      return newForm;
    }
    console.error('Supabase createForm insert failed, falling back to local store:', error.message);
  }

  const db = readLocalDb();
  db.forms.unshift(newForm);
  writeLocalDb(db);
  return newForm;
}

export async function saveForm(
  id: string,
  patch: Partial<WorkshopForm>
): Promise<WorkshopForm | null> {
  const now = new Date().toISOString();

  if (await isSupabaseAvailable()) {
    const existing = await getFormById(id);
    if (!existing) return null;
    const merged: WorkshopForm = {
      ...existing,
      ...patch,
      id,
      step1: patch.step1 ? { ...existing.step1, ...patch.step1 } : existing.step1,
      step2: patch.step2 ? { ...existing.step2, ...patch.step2 } : existing.step2,
      step3: patch.step3 ? { ...existing.step3, ...patch.step3 } : existing.step3,
      step4: patch.step4 ? { ...existing.step4, ...patch.step4 } : existing.step4,
      step5: patch.step5 ? { ...existing.step5, ...patch.step5 } : existing.step5,
      updatedAt: now,
    };
    const client = getSupabaseClient()!;

    // Fast path (migration 004): save master + all 5 steps atomically in ONE
    // RPC round-trip instead of 6 parallel table writes.
    const { error: rpcError } = await client.rpc('save_form_bundle', {
      p_id: id,
      p_payload: merged,
    });
    if (!rpcError) {
      return merged;
    }

    const rpcMissing =
      rpcError.code === 'PGRST202' ||
      /save_form_bundle|could not find the function/i.test(rpcError.message || '');
    if (!rpcMissing) {
      throw new Error(`Supabase save_form_bundle failed: ${rpcError.message}`);
    }

    // Backward-compatible fallback when migration 004 has not been applied.
    const results = await Promise.all([
      client
        .from('form_groups')
        .update({
          kode: merged.kode,
          nama_materi: merged.namaMateri,
          jalur: merged.jalur,
          status: merged.status,
          alasan_hapus: merged.alasanHapus || null,
          anggota_tim: merged.anggotaTim,
          jenjang_sasaran: merged.jenjangSasaran ?? [],
          profil_peserta: merged.profilPeserta || null,
          estimasi_peserta: merged.estimasiPeserta ?? null,
          deskripsi_singkat: merged.deskripsiSingkat || null,
          tujuan_umum: merged.tujuanUmum || null,
          konteks_kebutuhan: merged.konteksKebutuhan || null,
          hasil_diharapkan: merged.hasilDiharapkan || null,
          sumber_rujukan: merged.sumberRujukan ?? [],
          kode_katalog_2021: merged.kodeKatalog2021 || null,
          mandat: merged.mandat || null,
          gelombang: merged.gelombang || null,
          output_gelombang: merged.outputGelombang || null,
          rumah_terlibat: merged.rumahTerlibat ?? [],
          bentuk_kegiatan: merged.bentukKegiatan ?? [],
          durasi: merged.durasi || null,
          lima_area: merged.limaArea ?? [],
          tanggal_pengisian: merged.tanggalPengisian || null,
          sesi_lokakarya: merged.sesiLokakarya || null,
          parameter_terkait: merged.parameterTerkait ?? [],
          updated_at: now,
        })
        .eq('id', id),
      client.from('form_step1').upsert(
        {
          form_id: id,
          ku_id_1: merged.step1.kuId1,
          ku_id_2: merged.step1.kuId2,
          ku_id_3: merged.step1.kuId3,
          ai_score: merged.step1.aiScore ?? null,
          updated_at: now,
        },
        { onConflict: 'form_id' }
      ),
      client.from('form_step2').upsert(
        {
          form_id: id,
          karakter_id_1: merged.step2.karakterId1,
          karakter_id_2: merged.step2.karakterId2,
          karakter_id_3: merged.step2.karakterId3,
          ai_score: merged.step2.aiScore ?? null,
          updated_at: now,
        },
        { onConflict: 'form_id' }
      ),
      client.from('form_step3').upsert(
        {
          form_id: id,
          pk_id_1: merged.step3.pkId1,
          pk_id_2: merged.step3.pkId2,
          pk_id_3: merged.step3.pkId3,
          ai_score: merged.step3.aiScore ?? null,
          updated_at: now,
        },
        { onConflict: 'form_id' }
      ),
      client.from('form_step4').upsert(
        {
          form_id: id,
          sikap_spiritual: merged.step4.sikapSpiritual,
          sikap_sosial: merged.step4.sikapSosial,
          pengetahuan: merged.step4.pengetahuan,
          keterampilan: merged.step4.keterampilan,
          ai_generated: merged.step4.aiGenerated,
          parameter_per_ranah: merged.step4.parameterPerRanah ?? {},
          updated_at: now,
        },
        { onConflict: 'form_id' }
      ),
      client.from('form_step5').upsert(
        {
          form_id: id,
          tim_penulis: merged.step5.timPenulis,
          narasumber: merged.step5.narasumber,
          checklist: merged.step5.checklist,
          status: merged.step5.status,
          submitted_at: merged.step5.submittedAt,
          updated_at: now,
        },
        { onConflict: 'form_id' }
      ),
    ]);
    const writeError = results.find((result) => result.error)?.error;
    if (writeError) {
      throw new Error(`Supabase legacy save failed: ${writeError.message}`);
    }
    return merged;
  }

  const db = readLocalDb();
  const idx = db.forms.findIndex((f) => f.id === id);
  if (idx === -1) return null;
  const existing = db.forms[idx];
  const merged: WorkshopForm = {
    ...existing,
    ...patch,
    id,
    step1: patch.step1 ? { ...existing.step1, ...patch.step1 } : existing.step1,
    step2: patch.step2 ? { ...existing.step2, ...patch.step2 } : existing.step2,
    step3: patch.step3 ? { ...existing.step3, ...patch.step3 } : existing.step3,
    step4: patch.step4 ? { ...existing.step4, ...patch.step4 } : existing.step4,
    step5: patch.step5 ? { ...existing.step5, ...patch.step5 } : existing.step5,
    updatedAt: now,
  };
  db.forms[idx] = merged;
  writeLocalDb(db);
  return merged;
}

export async function deleteForm(id: string): Promise<boolean> {
  if (await isSupabaseAvailable()) {
    const client = getSupabaseClient()!;
    const { error } = await client.from('form_groups').delete().eq('id', id);
    return !error;
  }
  const db = readLocalDb();
  const before = db.forms.length;
  db.forms = db.forms.filter((f) => f.id !== id);
  if (db.forms.length !== before) {
    writeLocalDb(db);
    return true;
  }
  return false;
}

export async function logAiUsage(entry: AiUsageLogEntry): Promise<void> {
  try {
    if (await isSupabaseAvailable()) {
      const client = getSupabaseClient()!;
      await client.from('ai_usage_logs').insert({
        form_id: entry.formId ?? null,
        tipe: entry.tipe,
        input_hash: entry.inputHash,
        latency_ms: entry.latencyMs,
        cached: entry.cached,
      });
      return;
    }
    const db = readLocalDb();
    db.aiLogs = [entry, ...db.aiLogs].slice(0, 200);
    writeLocalDb(db);
  } catch {
    // Logging must never break primary API responses
  }
}
