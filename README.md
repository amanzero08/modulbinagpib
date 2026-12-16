# Modul Bina GPIB — Lokakarya Kolaboratif PKUPPG III

Aplikasi PWA untuk kerja kelompok penyusunan Modul–Materi Bina GPIB (Bagian 0 hingga Langkah 5): pemilihan Kemampuan Utama, Karakter Kristus, Perilaku Kunci (matriks T1↔T2), TIK, hingga usulan Tim Penulis — dengan kolaborasi real-time, Asisten AI Gemini, ekspor PDF/JSON, dan penyimpanan Supabase Cloud (fallback lokal otomatis saat offline).

**URL Aplikasi:** https://modulbina.amanharini.my.id/  
**Narasi aplikasi & aset Open Graph:** [docs/NARASI-APLIKASI.md](./docs/NARASI-APLIKASI.md)

## Menjalankan Lokal

1. Salin `.env.example` menjadi `.env`, lalu isi `GEMINI_API_KEY` dan kredensial Supabase (opsional — tanpa Supabase aplikasi memakai penyimpanan JSON lokal + WebSocket).
2. Pasang dependensi dan jalankan:
   ```bash
   npm install
   npm run dev
   ```
3. Buka `http://localhost:3000`.

Untuk menjalankan dengan Supabase self-hosted via Docker, lihat [README-DOCKER.md](./README-DOCKER.md).

## Skrip

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Server Express + Vite middleware (mode pengembangan) |
| `npm run build` | Build produksi PWA (code-split per rute & langkah) |
| `npm run start` | Jalankan server produksi (`dist/` + API) |
| `npm run lint` | Type-check TypeScript (`tsc --noEmit`) |
| `npm test` | Uji logika form, validasi, crosscheck, dan payload ekspor |
| `npm run sync-master` | Sinkronkan master resmi Excel (fundamental, karakter, PK T1/T2, relasi L/P) ke Supabase |

## Database Supabase

Skema & migrasi berada di `supabase/`:

- `init/001_initial.sql` — skema awal + seed PKUPPG III + publikasi realtime
- `migrations/002_add_bagian0_context.sql` — kolom konteks Bagian 0
- `migrations/003_excel_master_and_t2.sql` — tabel master resmi Excel, parameter pemimpin
- `migrations/004_performance_and_integrity.sql` — indeks performa, kolom `last_crosscheck`, RPC atomik `save_form_bundle`, trigger `updated_at`, kebijakan RLS eksplisit

Terapkan migrasi 002–004 bila database Supabase sudah ada (SQL Editor atau `psql`). Untuk instance Docker baru, seluruh migrasi otomatis dijalankan.

## Catatan Arsitektur & Optimasi

- **Penyimpanan**: `src/server/store.ts` memakai Supabase sebagai sumber utama dan fallback JSON lokal saat offline/tidak tersedia. Penyimpanan form menggunakan RPC `save_form_bundle` (satu round-trip atomik) dengan fallback kompatibel untuk database yang belum menjalankan migrasi 004.
- **Frontend**: pemuatan malas (code splitting) untuk Dashboard, Workspace, langkah 1–5, dan modul ekspor PDF; metrik dashboard dimemo-kan; pencarian memakai `useDeferredValue`; auto-save mempertahankan status `dirty` bila ada perubahan baru saat request berjalan.
- **Backend**: kompresi gzip untuk respons ≥ 1 KB, header cache untuk master data & aset ber-hash, rate limiter dengan pembersihan memori, heartbeat WebSocket, dan cache AI dengan batas ukuran.
- **Desain**: token terpusat di `src/design/` (warna, tipografi, radius, elevasi, motion).
