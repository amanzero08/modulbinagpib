# Product Requirements Document (PRD)
## Aplikasi PWA Form Kerja Kelompok – Lokakarya Kolaboratif Modul–Materi Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026
**Status:** Draft
**Pemilik Produk:** Departemen PPSDI-PPK, Bidang IV Majelis Sinode GPIB

---

## 1. Ringkasan Eksekutif

### 1.1 Latar Belakang
Lokakarya Kolaboratif Modul–Materi Bina GPIB berbasis PKUPPG III (2026–2046) memerlukan alat kerja digital yang memungkinkan kelompok peserta merancang materi bina secara terstruktur, kolaboratif, dan terintegrasi dengan kecerdasan buatan (AI). Form kerja kelompok saat ini masih berbasis dokumen Word/Excel yang menyulitkan sinkronisasi antar-anggota kelompok dan validasi konsistensi antar-langkah.

### 1.2 Visi Produk
Menyediakan platform PWA (Progressive Web App) berbasis web yang memungkinkan kelompok peserta lokakarya mengisi form kerja kolaboratif secara real-time, dengan bantuan AI untuk rekomendasi, crosscheck konsistensi, dan auto-fill Tujuan Instruksional Khusus (TIK).

### 1.3 Tujuan Bisnis
- Mempermudah proses pengisian form kerja kelompok dalam Lokakarya (9–11 Desember 2026)
- Menjamin konsistensi antar-langkah (KU → Karakter → PK → TIK)
- Mengurangi waktu penyusunan form dari 2-3 jam menjadi 45-60 menit
- Menghasilkan data terstruktur yang siap diekspor ke Tim Penulis

### 1.4 Sasaran Pengguna
| Persona | Deskripsi |
|---------|-----------|
| **Peserta Lokakarya** | Pendeta, Presbiter, warga GPIB yang mengisi form di kelompok |
| **Pemandu Diskusi** | Memandu alur pengisian, memastikan semua suara terakomodasi |
| **Pencatat** | Menginput jawaban ke form atas nama kelompok |
| **Tim Penulis** | Mengunduh hasil form sebagai rujukan penulisan materi |
| **Admin Departemen** | Memantau progress pengisian seluruh kelompok |

---

## 2. Ruang Lingkup Produk

### 2.1 In-Scope
- Form 6 bagian (Bagian 0 + Langkah 1–5)
- Multi-user real-time per form (tanpa autentikasi)
- AI recommendation untuk Langkah 1, 2, 3 (max 3 isian, ranked)
- AI crosscheck konsistensi antar-langkah
- AI auto-fill untuk Langkah 4 (TIK)
- Export PDF & JSON
- PWA (offline-first, installable)
- Desktop-first responsive design

### 2.2 Out-of-Scope (Fase 1)
- Autentikasi pengguna (akan ditambahkan di Fase 2)
- Mobile-first design
- Integrasi dengan sistem HR GPIB
- Payment gateway
- Social sharing

---

## 3. Fitur Utama

### 3.1 Bagian 0 – Identitas Kelompok & Materi
**Deskripsi:** Form pengisian data dasar sebelum masuk ke Langkah 1.

**Field:**
- Anggota Tim Kerja (dinamis, max 10 orang): nama, jemaat/mupel/lembaga
- Kode modul (text, contoh: "F4")
- Jalur (radio: Inti / Kategorial / Fungsional / Area)
- Nama materi (text)
- Status materi (radio: Perelevansian / Baru / Dihapus)
- Alasan (text, wajib jika status = Dihapus)

**Validasi:**
- Minimal 1 anggota tim
- Kode modul tidak boleh kosong
- Jika status = Dihapus, form berhenti di sini

### 3.2 Langkah 1 – Kemampuan Utama (KU)
**Deskripsi:** Pilih maksimal 3 dari 14 Kemampuan Utama, diurutkan berdasarkan relevansi.

**Field:**
- Pilihan 1 (wajib): dropdown dengan ranking AI
- Pilihan 2 (opsional): dropdown dengan ranking AI
- Pilihan 3 (opsional): dropdown dengan ranking AI

**Aturan Bisnis:**
- Setiap KU otomatis menampilkan Profil yang terkait
- Tidak boleh memilih KU yang sama berulang
- AI merekomendasikan top-3 berdasarkan nama materi + jalur

### 3.3 Langkah 2 – Karakter Kristus (Kompetensi Inti)
**Deskripsi:** Pilih maksimal 3 dari 35 Karakter Kristus (dikelompokkan berdasarkan **9 Kompetensi Fundamental** dari `3. TABEL KOMPETENSI_ib_draft151226.xlsx`, versi `draft151226`).

**Field:**
- Pilihan 1 (wajib)
- Pilihan 2 (opsional)
- Pilihan 3 (opsional)

**Aturan Bisnis:**
- AI merekomendasikan top-3 berdasarkan KU yang dipilih di Langkah 1
- Menampilkan definisi resmi dan Kompetensi Fundamental induknya saat di-hover

### 3.4 Langkah 3 – Perilaku Kunci (PK)
**Deskripsi:** Pilih maksimal 3 dari 49 Perilaku Kunci (Tabel 1), disertai **180 PK Tabel 2** sebagai indikator perilaku teramati melalui matriks `T` (Tidak Langsung), `L` (Langsung), dan `P` (Penunjang).

**Field:**
- Pilihan 1 (wajib)
- Pilihan 2 (opsional)
- Pilihan 3 (opsional)

**Aturan Bisnis:**
- AI merekomendasikan top-3 berdasarkan Profil dari Langkah 1 dan skor matriks `L`/`P` terhadap Karakter Langkah 2
- Filter otomatis: hanya tampilkan PK dari Profil yang dipilih di Langkah 1
- Menampilkan indikator teramati PK T2 (`L`/`P`) di bawah pilihan PK
- Tips: "Mulailah dari profil yang kelompok pilih di Langkah 1"

### 3.5 Langkah 4 – Dimensi Kompetensi (TIK)
**Deskripsi:** Rumuskan 4 Tujuan Instruksional Khusus dan (opsional) tautkan ke **7 Parameter Pemimpin Perubahan (`P1`–`P7`)** dari Dokumen Manusia-SDI-Keluarga.

**Field:**
- Sikap Spiritual (textarea, max 500 karakter) + Parameter (`P1`–`P7`, opsional)
- Sikap Sosial (textarea, max 500 karakter) + Parameter (`P1`–`P7`, opsional)
- Pengetahuan (textarea, max 500 karakter) + Parameter (`P1`–`P7`, opsional)
- Keterampilan (textarea, max 500 karakter) + Parameter (`P1`–`P7`, opsional)

**Fitur AI:**
- Tombol "Generate dengan AI" → auto-fill berdasarkan Langkah 1-3
- User dapat mengedit hasil AI
- Indikator "AI-generated" vs "manual"

### 3.6 Langkah 5 – Tim Penulis
**Deskripsi:** Usulkan maksimal 3 orang Tim Penulis + narasumber pendamping.

**Field:**
- 3 role (Koordinator Teologis, Penulis Konteks, Penulis Pembelajaran): nama, asal
- Narasumber pendamping (opsional): keahlian, nama, asal

**Validasi:**
- Minimal 1 Tim Penulis
- Ceklist: campuran gender, lintas jemaat, generasi muda

---

## 4. Kriteria Keberhasilan (Success Metrics)

| Metrik | Target | Cara Ukur |
|--------|--------|-----------|
| Waktu pengisian form | < 60 menit | Timestamp mulai–selesai |
| Konsistensi antar-langkah (AI score) | ≥ 80% | Crosscheck AI |
| Adoption rate saat Lokakarya | ≥ 90% kelompok | Jumlah form submitted |
| User satisfaction | ≥ 4/5 | Survey post-lokakarya |
| Zero data loss | 100% | Auto-save setiap 5 detik |

---

## 5. Asumsi & Kendala

### 5.1 Asumsi
- Peserta memiliki akses ke laptop/tablet dengan browser modern
- Koneksi internet tersedia di lokasi Lokakarya (fallback: offline mode)
- Data master (KU, Karakter, PK) sudah final per November 2026

### 5.2 Kendala
- Tidak ada autentikasi → risiko pengisian form oleh pihak tidak berwenang
- Keterbatasan API quota Gemini → perlu caching rekomendasi AI
- Waktu pengembangan terbatas (deadline: 8 Desember 2026 untuk uji coba)

---

## 6. Risiko & Mitigasi

| Risiko | Dampak | Probabilitas | Mitigasi |
|--------|--------|--------------|----------|
| AI hallucination | Rekomendasi tidak relevan | Sedang | Tampilkan reasoning + user override |
| Latency AI > 5 detik | UX buruk | Sedang | Streaming response + skeleton |
| Data master berubah | Form tidak sinkron | Rendah | Versioning tabel master |
| Offline sync conflict | Data hilang | Rendah | Last-write-wins + conflict log |
| Multi-user race condition | Data bertabrakan | Sedang | Supabase Realtime + optimistic UI |

---

## 7. Roadmap Produk

### Fase 1 (MVP) – 8 Desember 2026
- Form Bagian 0 + Langkah 1-5
- AI recommendation & crosscheck
- Multi-user real-time
- Export PDF

### Fase 2 – Q1 2027
- Autentikasi (SSO GPIB)
- Template library
- Version history
- Dashboard admin

### Fase 3 – Q2 2027
- Mobile-first optimization
- Integrasi Kurikulum Integratif
- Analytics & reporting

---

## 8. Dependensi

- **Dokumen Rujukan:**
  - PKUPPG III (2025)
  - Kamus Kompetensi (Naskah Teologis)
  - Katalog Materi Bina GPIB 2021
  - Kerangka Berpikir Modul–Materi Bina v3

- **Tim:**
  - Product Owner: Departemen PPSDI-PPK
  - Developer: Tim IT GPIB / vendor
  - AI Engineer: Specialist Gemini integration
  - Designer: UI/UX GPIB brand guideline

---

## 9. Persetujuan

| Peran | Nama | Tanda Tangan | Tanggal |
|-------|------|--------------|---------|
| Product Owner | _____________ | _____________ | _____________ |
| Tech Lead | _____________ | _____________ | _____________ |
| AI Engineer | _____________ | _____________ | _____________ |
```

---
