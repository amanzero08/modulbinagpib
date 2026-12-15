# UI/UX Specification
## Aplikasi PWA Form Modul-Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026

---

## 1. Prinsip Desain

### 1.1 Design Principles
1. **Desktop-first** – Optimal untuk laptop/tablet, responsive untuk mobile
2. **Clarity over creativity** – Form harus jelas, tidak membingungkan
3. **Progressive disclosure** – Tampilkan informasi sesuai tahap
4. **Real-time feedback** – User tahu apa yang terjadi
5. **Forgiving** – User bisa undo, edit, kembali

### 1.2 Brand Guidelines GPIB
- **Primary Color:** `#1E3A8A` (Biru GPIB)
- **Secondary Color:** `#F59E0B` (Kuning emas)
- **Accent Color:** `#10B981` (Hijau sukses)
- **Error Color:** `#EF4444` (Merah)
- **Typography:** Inter (UI), Merriweather (heading)
- **Logo:** Logo GPIB di header

---

## 2. Layout Utama

### 2.1 Struktur Halaman
```
┌─────────────────────────────────────────────────────────────────┐
│  HEADER                                                          │
│  [Logo GPIB]  Form Kerja Kelompok · Lokakarya Kolaboratif      │
│                                          [Status: Draft] [⚙️]  │
├─────────────────────────────────────────────────────────────────┤
│  STEPPER                                                         │
│  ● Bagian 0 ─── ○ Langkah 1 ─── ○ Langkah 2 ─── ○ Langkah 3   │
│               ─── ○ Langkah 4 ─── ○ Langkah 5                  │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────┐  ┌──────────────────────────┐ │
│  │                             │  │                          │ │
│  │   FORM AREA (65%)           │  │  AI ASSISTANT (35%)      │ │
│  │                             │  │                          │ │
│  │   [Input Fields]            │  │  💡 Rekomendasi AI       │ │
│  │                             │  │                          │ │
│  │                             │  │  1. KU #2 - Skor 95%     │ │
│  │                             │  │  2. KU #3 - Skor 87%     │ │
│  │                             │  │  3. KU #12 - Skor 82%    │ │
│  │                             │  │                          │ │
│  │                             │  │  ──────────────────────  │ │
│  │                             │  │                          │ │
│  │                             │  │  📊 Crosscheck           │ │
│  │                             │  │  ✅ Konsisten (88%)      │ │
│  │                             │  │                          │ │
│  └─────────────────────────────┘  └──────────────────────────┘ │
│                                                                  │
├─────────────────────────────────────────────────────────────────┤
│  FOOTER                                                          │
│  [← Sebelumnya]            [💾 Simpan Draft]   [Selanjutnya →]  │
└─────────────────────────────────────────────────────────────────┘
```

### 2.2 Breakpoints
| Nama | Width | Layout |
|------|-------|--------|
| Mobile | < 768px | Single column, AI panel di bawah |
| Tablet | 768-1024px | 2 column, AI panel 30% |
| Desktop | 1024-1440px | 2 column, AI panel 35% |
| Large Desktop | > 1440px | 2 column, max-width 1440px |

---

## 3. Komponen Utama

### 3.1 Stepper
```typescript
// Komponen: FormStepper
<Stepper>
  <Step status="completed" label="Bagian 0" />
  <Step status="current" label="Langkah 1" />
  <Step status="upcoming" label="Langkah 2" />
  <Step status="upcoming" label="Langkah 3" />
  <Step status="upcoming" label="Langkah 4" />
  <Step status="upcoming" label="Langkah 5" />
</Stepper>
```

**Aturan:**
- Status: `completed` (hijau ✓), `current` (biru), `upcoming` (abu-abu)
- Klik step yang sudah completed → bisa kembali
- Klik step upcoming → validasi step saat ini dulu

### 3.2 Form Area

#### Bagian 0 – Identitas
```
┌─────────────────────────────────────────────────────────┐
│  👥 Anggota Tim Kerja                                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 1. [Nama____________] [Jemaat/Mupel__________] [✕]│  │
│  │ 2. [Nama____________] [Jemaat/Mupel__________] [✕]│  │
│  │ 3. [Nama____________] [Jemaat/Mupel__________] [✕]│  │
│  │ [+ Tambah Anggota]                                │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  📋 Data Materi                                          │
│  Kode Modul:      [F4____]                               │
│  Jalur:           ( ) Inti  ( ) Kategorial               │
│                   (•) Fungsional  ( ) Area               │
│  Nama Materi:     [Pemendetaan____________________]      │
│  Status:          (•) Perelevansian  ( ) Baru  ( ) Dihapus│
│  Alasan (jika Dihapus): [________________________]       │
└─────────────────────────────────────────────────────────┘
```

#### Langkah 1 – Kemampuan Utama
```
┌─────────────────────────────────────────────────────────┐
│  🎯 Kemampuan Utama (pilih maksimal 3)                  │
│  Pertanyaan: Kemampuan pemimpin apa yang paling perlu   │
│  dibentuk oleh materi ini?                              │
│                                                          │
│  Pilihan 1 (wajib):                                      │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [Profil ▼] 1. Pemimpin yang bergantung...        │  │
│  │ [KU ▼] 2. Meneladani karakter Kristus...         │  │
│  │ Skor AI: 95%                                      │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  Pilihan 2 (opsional):                                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [Profil ▼] 2. Pemimpin yang etis...              │  │
│  │ [KU ▼] 3. Merangkul seluruh warga jemaat...      │  │
│  │ Skor AI: 87%                                      │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  Pilihan 3 (opsional):                                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │ [Profil ▼] 6. Pemimpin yang visioner...          │  │
│  │ [KU ▼] 12. Menyiapkan generasi tangguh...        │  │
│  │ Skor AI: 82%                                      │  │
│  └──────────────────────────────────────────────────┘  │
│                                                          │
│  [+ Tambah Pilihan] (disabled jika sudah 3)             │
└─────────────────────────────────────────────────────────┘
```

#### Langkah 4 – Dimensi Kompetensi
```
┌─────────────────────────────────────────────────────────┐
│  🎓 Dimensi Kompetensi (Tujuan Instruksional Khusus)    │
│  Rangkum hasil Langkah 1-3 menjadi rumusan TIK          │
│                                                          │
│  [✨ Generate dengan AI]  [🔄 Regenerate]               │
│                                                          │
│  Sikap Spiritual                                         │
│  Pertanyaan: Iman seperti apa yang menghidupi peserta?  │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Menghayati panggilan pemendetaan sebagai wujud   │  │
│  │ ketaatan dan ketergantungan mutlak pada...       │  │
│  └──────────────────────────────────────────────────┘  │
│  [AI-generated ✨] 187/500 karakter                     │
│                                                          │
│  Sikap Sosial                                            │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Melibatkan dan merangkul seluruh warga jemaat... │  │
│  └──────────────────────────────────────────────────┘  │
│  [AI-generated ✨] 165/500 karakter                     │
│                                                          │
│  Pengetahuan                                             │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Memahami teologi dan makna pemendetaan...        │  │
│  └──────────────────────────────────────────────────┘  │
│  [AI-generated ✨] 198/500 karakter                     │
│                                                          │
│  Keterampilan                                            │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Menyusun dan melaksanakan keputusan pelayanan... │  │
│  └──────────────────────────────────────────────────┘  │
│  [AI-generated ✨] 210/500 karakter                     │
└─────────────────────────────────────────────────────────┘
```

### 3.3 AI Assistant Panel

```
┌─────────────────────────────────────────┐
│  🤖 Asisten AI                          │
│  ─────────────────────────────────────  │
│                                          │
│  💡 Rekomendasi (Top 3)                 │
│  ┌────────────────────────────────────┐ │
│  │ 1. KU #2 - Skor 95%                │ │
│  │    Meneladani karakter Kristus...  │ │
│  │    [Pilih]                         │ │
│  ├────────────────────────────────────┤ │
│  │ 2. KU #3 - Skor 87%                │ │
│  │    Merangkul seluruh warga...      │ │
│  │    [Pilih]                         │ │
│  ├────────────────────────────────────┤ │
│  │ 3. KU #12 - Skor 82%               │ │
│  │    Menyiapkan generasi tangguh...  │ │
│  │    [Pilih]                         │ │
│  └────────────────────────────────────┘ │
│                                          │
│  📊 Crosscheck Konsistensi              │
│  ┌────────────────────────────────────┐ │
│  │ Overall Score: 88%                 │ │
│  │ ✅ PK-Profil Match                 │ │
│  │ ✅ Karakter-KU Alignment           │ │
│  │ ⚠️ TIK Reflection                  │ │
│  │    Saran: Tambahkan frasa...       │ │
│  └────────────────────────────────────┘ │
│                                          │
│  🕐 Terakhir diupdate: 2 menit lalu     │
└─────────────────────────────────────────┘
```

---

## 4. Interaksi & Animasi

### 4.1 Loading States
- **Skeleton loader** saat fetch data
- **Spinner** saat submit form
- **Streaming text** saat AI generate (typewriter effect)

### 4.2 Feedback
- **Toast notification** untuk sukses/error
- **Inline validation** untuk error field
- **Confetti animation** saat form selesai (opsional)

### 4.3 Transitions
- **Fade in/out** antar langkah (300ms)
- **Slide** AI panel recommendations
- **Scale** saat hover button

---

## 5. Accessibility (A11y)

### 5.1 Checklist
- [ ] Semua form field punya label
- [ ] Keyboard navigation (Tab, Enter, Esc)
- [ ] Focus indicator visible
- [ ] Color contrast ≥ 4.5:1
- [ ] Screen reader friendly (ARIA labels)
- [ ] Error message jelas dan spesifik

### 5.2 Keyboard Shortcuts
| Shortcut | Aksi |
|----------|------|
| `Ctrl + S` | Simpan draft |
| `Ctrl + Enter` | Lanjut ke step berikutnya |
| `Esc` | Tutup modal/AI panel |
| `Alt + ←` | Step sebelumnya |
| `Alt + →` | Step berikutnya |

---

## 6. Responsiveness

### 6.1 Mobile (< 768px)
- Stepper jadi horizontal scrollable
- AI panel pindah ke bawah form
- Tombol "Selanjutnya" sticky di bawah
- Font size reduced 10%

### 6.2 Tablet (768-1024px)
- 2 column layout
- AI panel 30% width
- Sidebar navigation

### 6.3 Desktop (> 1024px)
- 2 column layout
- AI panel 35% width
- Max width 1440px, centered

---

## 7. Error States

### 7.1 Network Error
```
┌─────────────────────────────────────────┐
│  ⚠️ Koneksi Terputus                    │
│                                          │
│  Data Anda tersimpan lokal.             │
│  Akan sync otomatis saat online.        │
│                                          │
│  [🔄 Coba Lagi]  [📥 Download Draft]    │
└─────────────────────────────────────────┘
```

### 7.2 AI Error
```
┌─────────────────────────────────────────┐
│  🤖 AI Sedang Tidak Tersedia            │
│                                          │
│  Anda tetap bisa memilih manual.        │
│  Rekomendasi akan muncul saat AI siap.  │
│                                          │
│  [✕ Tutup]                              │
└─────────────────────────────────────────┘
```

### 7.3 Validation Error
```
┌─────────────────────────────────────────┐
│  ❌ Ada field yang belum diisi          │
│                                          │
│  • Pilihan 1 (Kemampuan Utama) wajib    │
│  • Kode modul tidak boleh kosong        │
│                                          │
│  [Perbaiki Sekarang]                    │
└─────────────────────────────────────────┘
```

---

## 8. PWA Features

### 8.1 Install Prompt
```
┌─────────────────────────────────────────┐
│  📱 Pasang Aplikasi Form Modul-Bina     │
│                                          │
│  Akses cepat dari desktop Anda          │
│                                          │
│  [Pasang]  [Nanti]                      │
└─────────────────────────────────────────┘
```

### 8.2 Offline Mode
- Service worker cache semua static assets
- LocalStorage untuk draft form
- Sync queue saat online kembali
- Indikator "Offline" di header

### 8.3 Push Notification (Fase 2)
- Notifikasi saat ada update form
- Reminder deadline pengisian
```

---
