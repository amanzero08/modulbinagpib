# Menjalankan PWA Form Modul-Bina GPIB dengan Self-Hosted Supabase di Docker

Stack ini menyediakan instance **Supabase Self-Hosted** (PostgreSQL 15, PostgREST, Realtime, Kong API Gateway, dan Supabase Studio) yang berjalan bersama aplikasi PWA Desktop-First Form Kerja Kelompok GPIB.

## Prasyarat
- Docker Desktop / Docker Engine v24+ dengan Docker Compose v2
- Kunci API Google Gemini (`GEMINI_API_KEY`) untuk fitur Rekomendasi AI, Crosscheck Konsistensi, dan Generate TIK

## Langkah Menjalankan

1. Salin file konfigurasi lingkungan:
   ```bash
   cp .env.example .env
   ```
2. Isi `GEMINI_API_KEY` di dalam `.env` (serta ganti `POSTGRES_PASSWORD` & `JWT_SECRET` untuk lingkungan produksi).
3. Jalankan seluruh layanan (PostgreSQL + Supabase + Aplikasi PWA):
   ```bash
   docker compose up -d --build
   ```
4. Akses layanan:
   - **Aplikasi PWA Form Modul-Bina GPIB:** `http://localhost:3000`
   - **Supabase API Gateway (Kong):** `http://localhost:8000`
   - **Supabase Studio (GUI Database):** `http://localhost:3001`
   - **PostgreSQL Direct:** `localhost:54352` (user: `postgres`, db: `postgres`, port disesuaikan agar tidak bentrok dengan instance Postgres lain di `54322`)

## Skema & Seed Otomatis
File `supabase/init/001_initial.sql` beserta seluruh migrasi `supabase/migrations/002`–`004` otomatis dijalankan saat container PostgreSQL pertama kali dibuat (urutan alfabetis setelah init bawaan Supabase). Skema mencakup:
- Master data PKUPPG III: **7 Profil Pemimpin**, **14 Kemampuan Utama**, **35 Karakter Kristus**, **49 Perilaku Kunci**, serta tabel master resmi Excel (`kompetensi_fundamental`, `perilaku_kunci_t2`, `perilaku_kunci_relasi`) — isi tabel resmi Excel dengan menjalankan `npm run sync-master` setelah `.env` terisi
- Tabel form kolaboratif: `form_groups` (termasuk `last_crosscheck`, `parameter_terkait`), `form_step1`–`form_step5`, `ai_usage_logs`
- Indeks performa untuk daftar form, log AI, dan relasi matriks; fungsi RPC `save_form_bundle` untuk penyimpanan atomik satu round-trip; trigger `updated_at`
- RLS eksplisit untuk model tautan lokakarya tanpa-auth (master data read-only, data form baca/tulis) serta publikasi `supabase_realtime` untuk sinkronisasi real-time antar-anggota kelompok.

> Catatan: jika volume PostgreSQL sudah terlanjur dibuat sebelum perubahan ini, terapkan migrasi 002–004 secara manual melalui Supabase SQL Editor / `psql`.
