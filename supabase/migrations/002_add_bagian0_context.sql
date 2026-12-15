-- Migration 002: Add optional Kelompok B-F context fields to public.form_groups
-- All columns are nullable for full backward compatibility with existing rows.

ALTER TABLE public.form_groups
  -- Kelompok B: Konteks Sasaran
  ADD COLUMN IF NOT EXISTS jenjang_sasaran JSONB,
  ADD COLUMN IF NOT EXISTS profil_peserta TEXT,
  ADD COLUMN IF NOT EXISTS estimasi_peserta INTEGER,
  -- Kelompok C: Deskripsi & Tujuan
  ADD COLUMN IF NOT EXISTS deskripsi_singkat TEXT,
  ADD COLUMN IF NOT EXISTS tujuan_umum TEXT,
  ADD COLUMN IF NOT EXISTS konteks_kebutuhan TEXT,
  ADD COLUMN IF NOT EXISTS hasil_diharapkan TEXT,
  -- Kelompok D: Rujukan & Mandat
  ADD COLUMN IF NOT EXISTS sumber_rujukan JSONB,
  ADD COLUMN IF NOT EXISTS kode_katalog_2021 VARCHAR(50),
  ADD COLUMN IF NOT EXISTS mandat VARCHAR(255),
  ADD COLUMN IF NOT EXISTS gelombang VARCHAR(20),
  ADD COLUMN IF NOT EXISTS output_gelombang VARCHAR(50),
  -- Kelompok E: Siklus Bina: Empat Rumah
  ADD COLUMN IF NOT EXISTS rumah_terlibat JSONB,
  ADD COLUMN IF NOT EXISTS bentuk_kegiatan JSONB,
  ADD COLUMN IF NOT EXISTS durasi VARCHAR(100),
  ADD COLUMN IF NOT EXISTS lima_area JSONB,
  -- Kelompok F: Identitas Kelompok (Tambahan)
  ADD COLUMN IF NOT EXISTS tanggal_pengisian TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS sesi_lokakarya VARCHAR(20);
