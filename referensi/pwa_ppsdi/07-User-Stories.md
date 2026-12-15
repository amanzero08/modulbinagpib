
---

## 📄 File 7: `docs/07-USER-STORIES.md`

```markdown
# User Stories
## Aplikasi PWA Form Modul-Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026

---

## Epic 1: Pengisian Form

### US-1.1: Buat Form Baru
**Sebagai** peserta lokakarya,
**Saya ingin** membuat form baru untuk kelompok saya,
**Supaya** kami bisa mulai mengisi data materi.

**Acceptance Criteria:**
- User bisa akses `/form/baru`
- Form menampilkan field: kode, jalur, nama materi, status, anggota tim
- Setelah submit, redirect ke `/form/[formId]/bagian-0`
- Form ID di-generate sebagai UUID v4

---

### US-1.2: Isi Bagian 0
**Sebagai** pencatat kelompok,
**Saya ingin** mengisi identitas kelompok dan data materi,
**Supaya** form memiliki konteks yang jelas.

**Acceptance Criteria:**
- Field anggota tim dinamis (max 10)
- Validasi: minimal 1 anggota, kode tidak kosong
- Jika status = Dihapus, tampilkan field alasan
- Auto-save setiap 5 detik

---

### US-1.3: Pilih Kemampuan Utama (Langkah 1)
**Sebagai** kelompok peserta,
**Saya ingin** memilih maksimal 3 Kemampuan Utama,
**Supaya** kami menentukan arah kompetensi yang dibentuk.

**Acceptance Criteria:**
- Dropdown menampilkan 14 KU, grouped by profil
- AI merekomendasikan top-3 di panel kanan
- User bisa pilih sesuai rekomendasi atau override
- Tidak boleh pilih KU yang sama berulang
- Minimal 1 KU wajib dipilih

---

### US-1.4: Pilih Karakter Kristus (Langkah 2)
**Sebagai** kelompok peserta,
**Saya ingin** memilih maksimal 3 Karakter Kristus,
**Supaya** kami menentukan karakter yang perlu ditumbuhkan.

**Acceptance Criteria:**
- Dropdown menampilkan 35 karakter
- AI merekomendasikan berdasarkan KU di Langkah 1
- Hover karakter → tampilkan definisi
- Minimal 1 karakter wajib dipilih

---

### US-1.5: Pilih Perilaku Kunci (Langkah 3)
**Sebagai** kelompok peserta,
**Saya ingin** memilih maksimal 3 Perilaku Kunci,
**Supaya** kami menentukan perilaku nyata yang terlihat.

**Acceptance Criteria:**
- Dropdown difilter by profil dari Langkah 1
- AI merekomendasikan berdasarkan profil + KU + karakter
- Tips: "Mulailah dari profil yang dipilih di Langkah 1"
- Minimal 1 PK wajib dipilih

---

### US-1.6: Rumuskan TIK (Langkah 4)
**Sebagai** kelompok peserta,
**Saya ingin** merumuskan 4 Tujuan Instruksional Khusus,
**Supaya** kami memiliki rumusan kompetensi yang jelas.

**Acceptance Criteria:**
- 4 textarea: Sikap Spiritual, Sikap Sosial, Pengetahuan, Keterampilan
- Tombol "Generate dengan AI" → auto-fill
- User bisa edit hasil AI
- Indikator "AI-generated" vs "manual"
- Max 500 karakter per TIK

---

### US-1.7: Usulkan Tim Penulis (Langkah 5)
**Sebagai** kelompok peserta,
**Saya ingin** mengusulkan Tim Penulis,
**Supaya** materi bisa ditulis oleh orang yang tepat.

**Acceptance Criteria:**
- 3 role: Koordinator Teologis, Penulis Konteks, Penulis Pembelajaran
- Field: nama, asal (jemaat/mupel)
- Narasumber pendamping (opsional)
- Checklist: campuran gender, lintas jemaat, generasi muda
- Minimal 1 Tim Penulis

---

### US-1.8: Submit Form
**Sebagai** pemandu diskusi,
**Saya ingin** submit form setelah semua langkah selesai,
**Supaya** Tim Penulis bisa mulai bekerja.

**Acceptance Criteria:**
- Validasi semua langkah
- Crosscheck AI sebelum submit
- Status berubah menjadi "submitted"
- Generate PDF otomatis
- Download PDF

---

## Epic 2: Kolaborasi Real-time

### US-2.1: Multi-user Editing
**Sebagai** anggota kelompok,
**Saya ingin** mengisi form bersama anggota lain secara real-time,
**Supaya** kami bisa kolaborasi tanpa konflik.

**Acceptance Criteria:**
- Share link form ke anggota kelompok
- Perubahan langsung terlihat di semua user
- Indikator "sedang mengetik" (opsional)
- No data loss

---

### US-2.2: Auto-save
**Sebagai** pencatat,
**Saya ingin** form auto-save setiap beberapa detik,
**Supaya** data tidak hilang jika browser crash.

**Acceptance Criteria:**
- Auto-save setiap 5 detik
- Indikator "Tersimpan" di header
- Fallback ke localStorage jika offline

---

## Epic 3: AI Assistant

### US-3.1: Rekomendasi AI
**Sebagai** peserta yang bingung,
**Saya ingin** mendapatkan rekomendasi AI,
**Supaya** saya punya panduan dalam memilih.

**Acceptance Criteria:**
- AI tampilkan top-3 rekomendasi di panel kanan
- Skor 0-100 dan alasan singkat
- User bisa pilih atau override
- Loading state saat AI memproses

---

### US-3.2: Crosscheck Konsistensi
**Sebagai** pemandu diskusi,
**Saya ingin** memvalidasi konsistensi antar-langkah,
**Supaya** form yang dihasilkan koheren.

**Acceptance Criteria:**
- Crosscheck otomatis saat klik "Selanjutnya"
- Overall score 0-100
- Detail checks: pass/warning/fail
- Saran perbaikan jika ada warning

---

### US-3.3: Auto-fill TIK
**Sebagai** kelompok yang kesulitan merumuskan TIK,
**Saya ingin** AI generate draft TIK,
**Supaya** kami punya starting point.

**Acceptance Criteria:**
- Tombol "Generate dengan AI" di Langkah 4
- AI generate 4 TIK berdasarkan Langkah 1-3
- User bisa edit hasil
- Indikator "AI-generated"

---

## Epic 4: Export & Reporting

### US-4.1: Export PDF
**Sebagai** Tim Penulis,
**Saya ingin** mengunduh form sebagai PDF,
**Supaya** saya punya dokumen fisik untuk rujukan.

**Acceptance Criteria:**
- PDF sesuai format dokumen asli
- Include semua langkah
- Logo GPIB di header
- Download langsung

---

### US-4.2: Export JSON
**Sebagai** admin,
**Saya ingin** export semua form sebagai JSON,
**Supaya** data bisa diolah lebih lanjut.

**Acceptance Criteria:**
- Endpoint `/api/export/json/[formId]`
- Format JSON terstruktur
- Include metadata

---

## Epic 5: Admin Dashboard (Fase 2)

### US-5.1: Monitor Progress
**Sebagai** admin departemen,
**Saya ingin** melihat progress pengisian semua kelompok,
**Supaya** saya bisa follow up kelompok yang terlambat.

**Acceptance Criteria:**
- Dashboard menampilkan list semua form
- Status: draft/submitted
- Filter by jalur, status, tanggal
- Export list ke CSV

---

## Non-Functional Requirements

### NFR-1: Performance
- Page load < 2s
- API response < 500ms
- AI recommendation < 3s

### NFR-2: Reliability
- Uptime 99.5%
- Zero data loss
- Auto-recovery dari error

### NFR-3: Security
- No auth (Fase 1)
- Rate limiting
- Input sanitization

### NFR-4: Accessibility
- WCAG 2.1 AA
- Keyboard navigation
- Screen reader friendly