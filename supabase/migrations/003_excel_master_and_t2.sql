-- Migration 003: Official Excel master data (9 Fundamental, 35 Karakter/Inti, 49 PK T1, 180 PK T2, 756 T1<->T2 L/P relations)
-- Plus optional Parameter Pemimpin Perubahan fields for modules & Kompetensi Dasar (Langkah 4).

CREATE TABLE IF NOT EXISTS public.kompetensi_fundamental (
  id INTEGER PRIMARY KEY,
  nama VARCHAR(120) NOT NULL,
  version VARCHAR(30) DEFAULT 'draft151226' NOT NULL
);

ALTER TABLE public.karakter_kristus
  ADD COLUMN IF NOT EXISTS fundamental_id INTEGER REFERENCES public.kompetensi_fundamental(id),
  ADD COLUMN IF NOT EXISTS version VARCHAR(30) DEFAULT 'draft151226';

ALTER TABLE public.perilaku_kunci
  ADD COLUMN IF NOT EXISTS version VARCHAR(30) DEFAULT 'draft151226';

CREATE TABLE IF NOT EXISTS public.perilaku_kunci_t2 (
  id INTEGER PRIMARY KEY,
  karakter_id INTEGER NOT NULL REFERENCES public.karakter_kristus(id) ON DELETE CASCADE,
  deskripsi TEXT NOT NULL,
  potensi_irisan TEXT,
  catatan TEXT,
  version VARCHAR(30) DEFAULT 'draft151226' NOT NULL
);

CREATE TABLE IF NOT EXISTS public.perilaku_kunci_relasi (
  pk_t1_id INTEGER NOT NULL REFERENCES public.perilaku_kunci(id) ON DELETE CASCADE,
  pk_t2_id INTEGER NOT NULL REFERENCES public.perilaku_kunci_t2(id) ON DELETE CASCADE,
  tipe CHAR(1) NOT NULL CHECK (tipe IN ('L', 'P')),
  PRIMARY KEY (pk_t1_id, pk_t2_id)
);

-- Optional Parameter Pemimpin Perubahan fields (Kerangka Berpikir Bag. 5 & Dokumen Manusia-SDI-Keluarga)
ALTER TABLE public.form_groups
  ADD COLUMN IF NOT EXISTS parameter_terkait JSONB;

ALTER TABLE public.form_step4
  ADD COLUMN IF NOT EXISTS parameter_per_ranah JSONB;

CREATE INDEX IF NOT EXISTS idx_karakter_fundamental ON public.karakter_kristus(fundamental_id);
CREATE INDEX IF NOT EXISTS idx_pk_t2_karakter ON public.perilaku_kunci_t2(karakter_id);
CREATE INDEX IF NOT EXISTS idx_pk_relasi_t2 ON public.perilaku_kunci_relasi(pk_t2_id);

GRANT SELECT ON public.kompetensi_fundamental, public.perilaku_kunci_t2, public.perilaku_kunci_relasi TO anon, authenticated;
GRANT ALL ON public.kompetensi_fundamental, public.perilaku_kunci_t2, public.perilaku_kunci_relasi TO service_role;
