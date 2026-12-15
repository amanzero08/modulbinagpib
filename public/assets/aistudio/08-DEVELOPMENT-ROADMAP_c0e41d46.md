# Development Roadmap
## Aplikasi PWA Form Modul-Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026

---

## Timeline Overview

```
Des 2026          Jan 2027         Feb 2027         Mar 2027
├────────────────┼────────────────┼────────────────┼────────────────┤
│                │                │                │                │
│  MINGGU 1-2    │  MINGGU 3-4    │  MINGGU 5-8    │  MINGGU 9-12   │
│  ──────────    │  ──────────    │  ──────────    │  ──────────    │
│  Setup &       │  MVP Complete  │  Fase 2        │  Fase 3        │
│  Core Features │  & Testing     │  Auth & Admin  │  Mobile &      │
│                │                │                │  Analytics     │
│                │  🚀 LAUNCH     │                │                │
│                │  8 Des 2026    │                │                │
```

---

## Fase 1: MVP (8 Desember 2026)

### Sprint 1: Setup & Infrastructure (Hari 1-3)
**Goal:** Project scaffolded, database ready, basic routing works.

**Tasks:**
- [ ] Setup Next.js 14 + TypeScript + Tailwind + Shadcn
- [ ] Setup Supabase project + Drizzle ORM
- [ ] Create database schema + migration
- [ ] Seed master data (7 profil, 14 KU, 35 karakter, 49 PK)
- [ ] Setup PWA (manifest + service worker)
- [ ] Setup Vercel deployment
- [ ] Setup environment variables

**Deliverables:**
- Running app di localhost
- Database populated
- Deployed to Vercel (staging)

---

### Sprint 2: Bagian 0 + Langkah 1 (Hari 4-6)
**Goal:** User bisa buat form dan isi Langkah 1.

**Tasks:**
- [ ] Landing page + "Buat Form Baru"
- [ ] Form Bagian 0 (identitas + data materi)
- [ ] API endpoint CRUD form
- [ ] Form Langkah 1 (pilih KU)
- [ ] Integrasi Gemini AI untuk rekomendasi KU
- [ ] AI Assistant panel (right side)
- [ ] Auto-save (localStorage + Supabase)

**Deliverables:**
- User bisa buat form
- User bisa isi Bagian 0 + Langkah 1
- AI recommendation works

---

### Sprint 3: Langkah 2-3 (Hari 7-9)
**Goal:** User bisa isi Langkah 2 dan 3 dengan AI.

**Tasks:**
- [ ] Form Langkah 2 (pilih Karakter)
- [ ] AI recommendation untuk Karakter
- [ ] Form Langkah 3 (pilih PK)
- [ ] AI recommendation untuk PK (filtered by profil)
- [ ] Stepper navigation
- [ ] Validation logic

**Deliverables:**
- Full flow Bagian 0 → Langkah 3
- AI recommendations untuk semua langkah

---

### Sprint 4: Langkah 4-5 + Export (Hari 10-12)
**Goal:** User bisa isi Langkah 4-5 dan export PDF.

**Tasks:**
- [ ] Form Langkah 4 (TIK)
- [ ] AI generate TIK
- [ ] Form Langkah 5 (Tim Penulis)
- [ ] Crosscheck AI
- [ ] PDF generation (react-pdf)
- [ ] Submit flow

**Deliverables:**
- Full form completion
- PDF export works
- Form submission works

---

### Sprint 5: Real-time + Polish (Hari 13-15)
**Goal:** Multi-user collaboration + final polish.

**Tasks:**
- [ ] Supabase Realtime integration
- [ ] Multi-user editing (no conflict)
- [ ] Loading states + skeleton
- [ ] Error handling + fallback
- [ ] Responsive design (tablet + mobile)
- [ ] Accessibility audit
- [ ] Performance optimization

**Deliverables:**
- Multi-user collaboration works
- Production-ready app
- 🚀 **LAUNCH: 8 Desember 2026**

---

## Fase 2: Auth & Admin (Januari 2027)

### Sprint 6: Autentikasi
**Tasks:**
- [ ] Integrasi SSO GPIB (atau email magic link)
- [ ] User roles (peserta, admin)
- [ ] Protect routes
- [ ] Session management

### Sprint 7: Admin Dashboard
**Tasks:**
- [ ] Dashboard list semua form
- [ ] Filter & search
- [ ] Export CSV
- [ ] Analytics (submission rate, AI usage)

### Sprint 8: Advanced Features
**Tasks:**
- [ ] Template library
- [ ] Version history
- [ ] Duplicate form
- [ ] Bulk operations

---

## Fase 3: Mobile & Analytics (Februari-Maret 2027)

### Sprint 9: Mobile Optimization
**Tasks:**
- [ ] Mobile-first redesign
- [ ] Touch-friendly UI
- [ ] Offline mode improvements
- [ ] Push notifications

### Sprint 10: Analytics & Reporting
**Tasks:**
- [ ] Detailed analytics dashboard
- [ ] AI usage reports
- [ ] Cost tracking
- [ ] User feedback system

### Sprint 11: Integration
**Tasks:**
- [ ] Integrate with Kurikulum Integratif
- [ ] API untuk sistem lain
- [ ] Webhook support

---

## Resource Allocation

### Tim Inti (Fase 1)
| Role | FTE | Duration |
|------|-----|----------|
| Full-stack Developer | 1.0 | 15 hari |
| AI Engineer (part-time) | 0.3 | 15 hari |
| UI/UX Designer (part-time) | 0.2 | 10 hari |
| QA Tester (part-time) | 0.3 | 5 hari |
| Product Owner | 0.2 | 15 hari |

**Total:** ~2.0 FTE × 15 hari = 30 orang-hari

---

## Milestones

| Tanggal | Milestone | Status |
|---------|-----------|--------|
| 15 Des 2026 | Setup & schema selesai | ⏳ |
| 18 Des 2026 | Bagian 0 + Langkah 1 works | ⏳ |
| 21 Des 2026 | Langkah 2-3 works | ⏳ |
| 24 Des 2026 | Langkah 4-5 + PDF works | ⏳ |
| 27 Des 2026 | Real-time + polish | ⏳ |
| **8 Des 2026** | **🚀 LAUNCH MVP** | ⏳ |
| 31 Jan 2027 | Fase 2 (Auth + Admin) selesai | ⏳ |
| 31 Mar 2027 | Fase 3 (Mobile + Analytics) selesai | ⏳ |

---

## Risk Mitigation

| Risiko | Mitigasi |
|--------|----------|
| Deadline 8 Des terlalu mepet | Prioritaskan fitur core, tunda nice-to-have |
| Gemini API quota limit | Cache aggressively, fallback ke manual |
| Real-time conflict | Last-write-wins + conflict log |
| User adoption rendah | Training session + dokumentasi jelas |

---

## Success Criteria

### Fase 1 (MVP)
- [ ] 90% kelompok menggunakan app saat Lokakarya
- [ ] Average form completion time < 60 menit
- [ ] AI recommendation accuracy > 80%
- [ ] Zero critical bugs
- [ ] User satisfaction ≥ 4/5

### Fase 2
- [ ] 100% form terautentikasi
- [ ] Admin dashboard used daily
- [ ] Template library > 10 templates

### Fase 3
- [ ] Mobile usage > 30%
- [ ] Offline mode works reliably
- [ ] Cost per form < $1
