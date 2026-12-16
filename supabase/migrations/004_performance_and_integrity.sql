-- ============================================================================
-- Migration 004: Performance, atomicity & integrity hardening
--
-- 1. Persist `last_crosscheck` on form_groups (previously lost on reload).
-- 2. Add indexes matching the dashboard/form access patterns.
-- 3. Atomic single-round-trip save via `save_form_bundle` RPC.
-- 4. Auto-maintain `updated_at` with triggers.
-- 5. Explicit RLS policies preserving the current no-auth workshop-link model
--    (read/write for anon & authenticated on form tables; read-only master data).
-- ============================================================================

-- 1. Missing persisted column ------------------------------------------------
ALTER TABLE public.form_groups
  ADD COLUMN IF NOT EXISTS last_crosscheck JSONB;

-- 2. Indexes -----------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_form_groups_updated_at
  ON public.form_groups (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_form_groups_status_updated
  ON public.form_groups (status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_form_groups_jalur_updated
  ON public.form_groups (jalur, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_form_groups_kode
  ON public.form_groups (upper(kode));
CREATE INDEX IF NOT EXISTS idx_ai_logs_form_created
  ON public.ai_usage_logs (form_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_logs_tipe_created
  ON public.ai_usage_logs (tipe, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pk_relasi_t1_tipe
  ON public.perilaku_kunci_relasi (pk_t1_id, tipe);
CREATE INDEX IF NOT EXISTS idx_pk_t1_profil
  ON public.perilaku_kunci (profil_id, id);

-- 3. Atomic save RPC ---------------------------------------------------------
-- One HTTP round-trip replaces the 1 SELECT + 6 writes previously issued by
-- store.saveForm. `p_payload` is the merged camelCase WorkshopForm JSON.
CREATE OR REPLACE FUNCTION public.save_form_bundle(p_id UUID, p_payload JSONB)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now   TIMESTAMPTZ := COALESCE(NULLIF(p_payload->>'updatedAt', '')::timestamptz, NOW());
  v_step1 JSONB := COALESCE(p_payload->'step1', '{}'::jsonb);
  v_step2 JSONB := COALESCE(p_payload->'step2', '{}'::jsonb);
  v_step3 JSONB := COALESCE(p_payload->'step3', '{}'::jsonb);
  v_step4 JSONB := COALESCE(p_payload->'step4', '{}'::jsonb);
  v_step5 JSONB := COALESCE(p_payload->'step5', '{}'::jsonb);
BEGIN
  UPDATE public.form_groups SET
    kode               = COALESCE(p_payload->>'kode', kode),
    nama_materi        = COALESCE(p_payload->>'namaMateri', nama_materi),
    jalur              = COALESCE(p_payload->>'jalur', jalur),
    status             = COALESCE(p_payload->>'status', status),
    alasan_hapus       = NULLIF(p_payload->>'alasanHapus', ''),
    anggota_tim        = COALESCE(p_payload->'anggotaTim', anggota_tim),
    jenjang_sasaran    = COALESCE(p_payload->'jenjangSasaran', '[]'::jsonb),
    profil_peserta     = NULLIF(p_payload->>'profilPeserta', ''),
    estimasi_peserta   = CASE
                           WHEN p_payload ? 'estimasiPeserta'
                                AND jsonb_typeof(p_payload->'estimasiPeserta') = 'number'
                           THEN (p_payload->>'estimasiPeserta')::integer
                           ELSE NULL
                         END,
    deskripsi_singkat  = NULLIF(p_payload->>'deskripsiSingkat', ''),
    tujuan_umum        = NULLIF(p_payload->>'tujuanUmum', ''),
    konteks_kebutuhan  = NULLIF(p_payload->>'konteksKebutuhan', ''),
    hasil_diharapkan   = NULLIF(p_payload->>'hasilDiharapkan', ''),
    sumber_rujukan     = COALESCE(p_payload->'sumberRujukan', '[]'::jsonb),
    kode_katalog_2021  = NULLIF(p_payload->>'kodeKatalog2021', ''),
    mandat             = NULLIF(p_payload->>'mandat', ''),
    gelombang          = NULLIF(p_payload->>'gelombang', ''),
    output_gelombang   = NULLIF(p_payload->>'outputGelombang', ''),
    rumah_terlibat     = COALESCE(p_payload->'rumahTerlibat', '[]'::jsonb),
    bentuk_kegiatan    = COALESCE(p_payload->'bentukKegiatan', '[]'::jsonb),
    durasi             = NULLIF(p_payload->>'durasi', ''),
    lima_area          = COALESCE(p_payload->'limaArea', '[]'::jsonb),
    tanggal_pengisian  = NULLIF(p_payload->>'tanggalPengisian', '')::timestamptz,
    sesi_lokakarya     = NULLIF(p_payload->>'sesiLokakarya', ''),
    parameter_terkait  = COALESCE(p_payload->'parameterTerkait', '[]'::jsonb),
    last_crosscheck    = CASE
                           WHEN p_payload ? 'lastCrosscheck'
                           THEN NULLIF(p_payload->'lastCrosscheck', 'null'::jsonb)
                           ELSE last_crosscheck
                         END,
    updated_at         = v_now
  WHERE id = p_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FORM_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.form_step1 (form_id, ku_id_1, ku_id_2, ku_id_3, ai_score, updated_at)
  VALUES (
    p_id,
    (v_step1->>'kuId1')::integer,
    (v_step1->>'kuId2')::integer,
    (v_step1->>'kuId3')::integer,
    NULLIF(v_step1->'aiScore', 'null'::jsonb),
    v_now
  )
  ON CONFLICT (form_id) DO UPDATE SET
    ku_id_1 = EXCLUDED.ku_id_1,
    ku_id_2 = EXCLUDED.ku_id_2,
    ku_id_3 = EXCLUDED.ku_id_3,
    ai_score = EXCLUDED.ai_score,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.form_step2 (form_id, karakter_id_1, karakter_id_2, karakter_id_3, ai_score, updated_at)
  VALUES (
    p_id,
    (v_step2->>'karakterId1')::integer,
    (v_step2->>'karakterId2')::integer,
    (v_step2->>'karakterId3')::integer,
    NULLIF(v_step2->'aiScore', 'null'::jsonb),
    v_now
  )
  ON CONFLICT (form_id) DO UPDATE SET
    karakter_id_1 = EXCLUDED.karakter_id_1,
    karakter_id_2 = EXCLUDED.karakter_id_2,
    karakter_id_3 = EXCLUDED.karakter_id_3,
    ai_score = EXCLUDED.ai_score,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.form_step3 (form_id, pk_id_1, pk_id_2, pk_id_3, ai_score, updated_at)
  VALUES (
    p_id,
    (v_step3->>'pkId1')::integer,
    (v_step3->>'pkId2')::integer,
    (v_step3->>'pkId3')::integer,
    NULLIF(v_step3->'aiScore', 'null'::jsonb),
    v_now
  )
  ON CONFLICT (form_id) DO UPDATE SET
    pk_id_1 = EXCLUDED.pk_id_1,
    pk_id_2 = EXCLUDED.pk_id_2,
    pk_id_3 = EXCLUDED.pk_id_3,
    ai_score = EXCLUDED.ai_score,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.form_step4
    (form_id, sikap_spiritual, sikap_sosial, pengetahuan, keterampilan, ai_generated, parameter_per_ranah, updated_at)
  VALUES (
    p_id,
    COALESCE(v_step4->>'sikapSpiritual', ''),
    COALESCE(v_step4->>'sikapSosial', ''),
    COALESCE(v_step4->>'pengetahuan', ''),
    COALESCE(v_step4->>'keterampilan', ''),
    COALESCE((v_step4->>'aiGenerated')::boolean, FALSE),
    COALESCE(v_step4->'parameterPerRanah', '{}'::jsonb),
    v_now
  )
  ON CONFLICT (form_id) DO UPDATE SET
    sikap_spiritual = EXCLUDED.sikap_spiritual,
    sikap_sosial = EXCLUDED.sikap_sosial,
    pengetahuan = EXCLUDED.pengetahuan,
    keterampilan = EXCLUDED.keterampilan,
    ai_generated = EXCLUDED.ai_generated,
    parameter_per_ranah = EXCLUDED.parameter_per_ranah,
    updated_at = EXCLUDED.updated_at;

  INSERT INTO public.form_step5
    (form_id, tim_penulis, narasumber, checklist, status, submitted_at, updated_at)
  VALUES (
    p_id,
    COALESCE(v_step5->'timPenulis', '[]'::jsonb),
    NULLIF(v_step5->'narasumber', 'null'::jsonb),
    COALESCE(v_step5->'checklist', '{}'::jsonb),
    COALESCE(v_step5->>'status', 'draft'),
    NULLIF(v_step5->>'submittedAt', '')::timestamptz,
    v_now
  )
  ON CONFLICT (form_id) DO UPDATE SET
    tim_penulis = EXCLUDED.tim_penulis,
    narasumber = EXCLUDED.narasumber,
    checklist = EXCLUDED.checklist,
    status = EXCLUDED.status,
    submitted_at = EXCLUDED.submitted_at,
    updated_at = EXCLUDED.updated_at;
END;
$$;

REVOKE ALL ON FUNCTION public.save_form_bundle(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_form_bundle(UUID, JSONB) TO anon, authenticated, service_role;

-- 4. updated_at triggers -----------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'form_groups', 'form_step1', 'form_step2', 'form_step3', 'form_step4', 'form_step5'
  ]) LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON public.%I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      t
    );
  END LOOP;
END $$;

-- 5. Explicit RLS policies ---------------------------------------------------
-- The workshop currently uses shareable no-auth links, so form tables remain
-- open to anon/authenticated by design; master data is read-only. When proper
-- authentication is introduced, tighten the `workshop_*` policies instead of
-- disabling RLS.
DO $$
DECLARE
  t TEXT;
BEGIN
  -- Master data: public read-only
  FOR t IN SELECT unnest(ARRAY[
    'profil_pemimpin',
    'kemampuan_utama',
    'karakter_kristus',
    'perilaku_kunci',
    'kompetensi_fundamental',
    'perilaku_kunci_t2',
    'perilaku_kunci_relasi'
  ]) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS workshop_master_read ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY workshop_master_read ON public.%I FOR SELECT TO anon, authenticated USING (true)',
      t
    );
  END LOOP;

  -- Form data & AI logs: collaborative link model (read/write)
  FOR t IN SELECT unnest(ARRAY[
    'form_groups', 'form_step1', 'form_step2', 'form_step3', 'form_step4', 'form_step5', 'ai_usage_logs'
  ]) LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS workshop_form_read ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS workshop_form_insert ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS workshop_form_update ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS workshop_form_delete ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY workshop_form_read ON public.%I FOR SELECT TO anon, authenticated USING (true)',
      t
    );
    EXECUTE format(
      'CREATE POLICY workshop_form_insert ON public.%I FOR INSERT TO anon, authenticated WITH CHECK (true)',
      t
    );
    EXECUTE format(
      'CREATE POLICY workshop_form_update ON public.%I FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true)',
      t
    );
    EXECUTE format(
      'CREATE POLICY workshop_form_delete ON public.%I FOR DELETE TO anon, authenticated USING (true)',
      t
    );
  END LOOP;
END $$;
