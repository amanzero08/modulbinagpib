import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import {
  KARAKTER_KRISTUS,
  KOMPETENSI_FUNDAMENTAL,
  MASTER_DATA_VERSION,
  PERILAKU_KUNCI,
  PERILAKU_KUNCI_RELASI,
  PERILAKU_KUNCI_T2,
} from '../data/master-data.ts';

async function sync() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY wajib ada di .env');
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // 1. Clear old forms that referenced legacy IDs (per user approval)
  const { error: delFormsErr } = await supabase
    .from('form_groups')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  if (delFormsErr) {
    console.warn('Warning clearing form_groups:', delFormsErr.message);
  } else {
    console.log('Cleared legacy form_groups rows.');
  }

  // 2. Upsert 9 Kompetensi Fundamental
  const { error: fundErr } = await supabase.from('kompetensi_fundamental').upsert(
    KOMPETENSI_FUNDAMENTAL.map((f) => ({
      id: f.id,
      nama: f.nama,
      version: MASTER_DATA_VERSION,
    })),
    { onConflict: 'id' }
  );
  if (fundErr) throw new Error(`kompetensi_fundamental: ${fundErr.message}`);

  // 3. Upsert 35 Karakter Kristus (Kompetensi Inti)
  const { error: karErr } = await supabase.from('karakter_kristus').upsert(
    KARAKTER_KRISTUS.map((k) => ({
      id: k.id,
      fundamental_id: k.fundamentalId,
      nama: k.nama,
      definisi: k.definisi,
      version: MASTER_DATA_VERSION,
    })),
    { onConflict: 'id' }
  );
  if (karErr) throw new Error(`karakter_kristus: ${karErr.message}`);

  // 4. Upsert 49 Perilaku Kunci (Tabel 1)
  const { error: pk1Err } = await supabase.from('perilaku_kunci').upsert(
    PERILAKU_KUNCI.map((pk) => ({
      id: pk.id,
      profil_id: pk.profilId,
      deskripsi: pk.deskripsi,
      version: MASTER_DATA_VERSION,
    })),
    { onConflict: 'id' }
  );
  if (pk1Err) throw new Error(`perilaku_kunci: ${pk1Err.message}`);

  // 5. Upsert 180 Perilaku Kunci T2 (Tabel 2)
  const { error: pk2Err } = await supabase.from('perilaku_kunci_t2').upsert(
    PERILAKU_KUNCI_T2.map((pk) => ({
      id: pk.id,
      karakter_id: pk.karakterId,
      deskripsi: pk.deskripsi,
      potensi_irisan: pk.potensiIrisan ?? null,
      catatan: pk.catatan ?? null,
      version: MASTER_DATA_VERSION,
    })),
    { onConflict: 'id' }
  );
  if (pk2Err) throw new Error(`perilaku_kunci_t2: ${pk2Err.message}`);

  // 6. Replace 756 T1<->T2 L/P relations (batched to keep requests small)
  const { error: delRelErr } = await supabase
    .from('perilaku_kunci_relasi')
    .delete()
    .gte('pk_t1_id', 0);
  if (delRelErr) throw new Error(`delete perilaku_kunci_relasi: ${delRelErr.message}`);

  const relationRows = PERILAKU_KUNCI_RELASI.map((r) => ({
    pk_t1_id: r.pkT1Id,
    pk_t2_id: r.pkT2Id,
    tipe: r.tipe,
  }));
  const CHUNK_SIZE = 250;
  for (let i = 0; i < relationRows.length; i += CHUNK_SIZE) {
    const { error: relErr } = await supabase
      .from('perilaku_kunci_relasi')
      .insert(relationRows.slice(i, i + CHUNK_SIZE));
    if (relErr) throw new Error(`insert perilaku_kunci_relasi: ${relErr.message}`);
  }

  console.log(
    `Synced official master (${MASTER_DATA_VERSION}): 9 fundamental, 35 karakter, 49 PK T1, 180 PK T2, ${PERILAKU_KUNCI_RELASI.length} relasi.`
  );
}

sync().catch((err) => {
  console.error('Sync failed:', err.message);
  process.exit(1);
});
