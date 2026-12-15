# Technical Architecture Document
## Aplikasi PWA Form Modul-Bina GPIB

**Versi:** 1.0.0
**Tanggal:** 15 Desember 2026

---

## 1. Stack Teknologi

### 1.1 Frontend
| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| Next.js | 14+ (App Router) | Framework React + SSR/SSG |
| React | 18+ | UI library |
| TypeScript | 5+ | Type safety |
| Tailwind CSS | 3+ | Utility-first CSS |
| Shadcn UI | Latest | Component library |
| React Hook Form | 7+ | Form state management |
| Zod | 3+ | Schema validation |
| Zustand | 4+ | Client state |
| next-pwa | - | PWA support |

### 1.2 Backend & Database
| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| Supabase | Latest | PostgreSQL + Realtime + Storage |
| Drizzle ORM | 0.29+ | Type-safe SQL |
| Next.js API Routes | - | Backend endpoints |

### 1.3 AI & External Services
| Teknologi | Versi | Fungsi |
|-----------|-------|--------|
| Google Gemini | 1.5 Pro / Flash | Recommendation, crosscheck, auto-fill |
| Vercel AI SDK | 3+ | Streaming AI responses |

### 1.4 DevOps & Tools
| Tool | Fungsi |
|------|--------|
| Vercel | Deployment |
| GitHub | Version control |
| pnpm | Package manager |
| ESLint + Prettier | Code quality |

---

## 2. Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT (PWA)                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  Next.js App │  │ Shadcn UI    │  │  Zustand Store       │  │
│  │  (App Router)│  │ Components   │  │  (form state)        │  │
│  └──────┬───────┘  └──────────────┘  └──────────┬───────────┘  │
│         │                                         │              │
│         │         ┌───────────────────┐          │              │
│         └────────►│  React Query      │◄─────────┘              │
│                   │  (data fetching)  │                         │
│                   └─────────┬─────────┘                         │
└─────────────────────────────┼───────────────────────────────────┘
                              │ HTTPS
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     NEXT.JS API LAYER                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │ /api/form/*  │  │ /api/ai/*    │  │ /api/export/*        │  │
│  │ CRUD form    │  │ Gemini calls │  │ PDF/JSON generation  │  │
│  └──────┬───────┘  └──────┬───────┘  └──────────────────────┘  │
└─────────┼─────────────────┼─────────────────────────────────────┘
          │                 │
          ▼                 ▼
┌──────────────────┐  ┌──────────────────┐
│   SUPABASE       │  │  GEMINI API      │
│  ┌────────────┐  │  │  ┌────────────┐  │
│  │ PostgreSQL │  │  │  │ 1.5 Pro    │  │
│  │ (Drizzle)  │  │  │  │ (recommend)│  │
│  └────────────┘  │  │  └────────────┘  │
│  ┌────────────┐  │  │  ┌────────────┐  │
│  │ Realtime   │  │  │  │ 1.5 Flash  │  │
│  │ (collab)   │  │  │  │ (crosscheck│  │
│  └────────────┘  │  │  │  fast)     │  │
└──────────────────┘  └──────────────────┘
```

---

## 3. Struktur Folder

```
form-modul-bina/
├── docs/                          # Dokumentasi (file ini)
├── public/
│   ├── manifest.json              # PWA manifest
│   ├── sw.js                      # Service worker
│   └── icons/                     # App icons
├── src/
│   ├── app/
│   │   ├── layout.tsx             # Root layout
│   │   ├── page.tsx               # Landing page
│   │   ├── form/
│   │   │   ├── [formId]/
│   │   │   │   ├── page.tsx       # Form container
│   │   │   │   ├── bagian-0/
│   │   │   │   ├── langkah-1/
│   │   │   │   ├── langkah-2/
│   │   │   │   ├── langkah-3/
│   │   │   │   ├── langkah-4/
│   │   │   │   └── langkah-5/
│   │   │   └── baru/
│   │   │       └── page.tsx       # Create new form
│   │   ├── api/
│   │   │   ├── form/
│   │   │   │   ├── route.ts       # GET/POST forms
│   │   │   │   └── [formId]/
│   │   │   │       └── route.ts   # GET/PUT/DELETE form
│   │   │   ├── ai/
│   │   │   │   ├── recommend/route.ts
│   │   │   │   ├── crosscheck/route.ts
│   │   │   │   └── generate-tik/route.ts
│   │   │   └── export/
│   │   │       └── pdf/route.ts
│   │   └── admin/
│   │       └── page.tsx           # Admin dashboard
│   ├── components/
│   │   ├── ui/                    # Shadcn components
│   │   ├── form/
│   │   │   ├── form-stepper.tsx
│   │   │   ├── bagian-0-form.tsx
│   │   │   ├── langkah-1-form.tsx
│   │   │   ├── langkah-2-form.tsx
│   │   │   ├── langkah-3-form.tsx
│   │   │   ├── langkah-4-form.tsx
│   │   │   ├── langkah-5-form.tsx
│   │   │   └── ai-assistant-panel.tsx
│   │   └── shared/
│   │       ├── header.tsx
│   │       ├── sidebar.tsx
│   │       └── loading-skeleton.tsx
│   ├── lib/
│   │   ├── db/
│   │   │   ├── schema.ts          # Drizzle schema
│   │   │   ├── index.ts           # DB client
│   │   │   └── seed.ts            # Seed data
│   │   ├── ai/
│   │   │   ├── gemini.ts          # Gemini client
│   │   │   ├── prompts/
│   │   │   │   ├── recommend.ts
│   │   │   │   ├── crosscheck.ts
│   │   │   │   └── generate-tik.ts
│   │   │   └── cache.ts           # AI response cache
│   │   ├── validators/
│   │   │   ├── form-schema.ts     # Zod schemas
│   │   │   └── ai-response.ts
│   │   ├── utils/
│   │   │   ├── cn.ts              # Classnames
│   │   │   ├── pdf-generator.ts
│   │   │   └── export.ts
│   │   └── constants/
│   │       ├── profil.ts
│   │       ├── karakter.ts
│   │       └── perilaku-kunci.ts
│   ├── hooks/
│   │   ├── use-form.ts
│   │   ├── use-ai-recommend.ts
│   │   ├── use-realtime.ts
│   │   └── use-autosave.ts
│   ├── stores/
│   │   └── form-store.ts          # Zustand store
│   └── types/
│       ├── form.ts
│       ├── ai.ts
│       └── database.ts
├── drizzle.config.ts
├── next.config.js
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── .env.local
```

---

## 4. Alur Data

### 4.1 Alur Pengisian Form
```
User buka /form/baru
    │
    ▼
POST /api/form → Supabase insert form_groups
    │
    ▼
Redirect ke /form/[formId]/bagian-0
    │
    ▼
User isi Bagian 0 → Zustand store → Autosave (5s)
    │
    ▼
POST /api/form/[formId]/bagian-0 → Supabase update
    │
    ▼
Realtime broadcast ke semua user di form yang sama
    │
    ▼
User klik "Selanjutnya" → Langkah 1
    │
    ▼
GET /api/ai/recommend?step=1&materi=... → Gemini
    │
    ▼
Tampilkan top-3 rekomendasi → User pilih
    │
    ▼
... (ulangi untuk Langkah 2-5)
    │
    ▼
User klik "Selesai" → Generate PDF → Download
```

### 4.2 Alur Kolaborasi Real-time
```
User A edit field X
    │
    ▼
Zustand update local state
    │
    ▼
Supabase Realtime broadcast
    │
    ▼
User B, C, D terima update
    │
    ▼
UI mereka auto-refresh
```

---

## 5. Strategi Caching AI

| Tipe | Cache Duration | Key |
|------|----------------|-----|
| Rekomendasi KU | 24 jam | `rec:ku:{materiId}:{jalur}` |
| Rekomendasi Karakter | 24 jam | `rec:karakter:{kuIds.join(',')}` |
| Rekomendasi PK | 24 jam | `rec:pk:{profilIds.join(',')}` |
| Crosscheck | 5 menit | `cross:{formId}:{hash}` |
| Generate TIK | 1 jam | `tik:{hashStep123}` |

**Implementasi:** Redis (via Supabase Edge Functions) atau in-memory cache untuk MVP.

---

## 6. Keamanan

### 6.1 Tanpa Autentikasi (Fase 1)
- Form ID adalah UUID v4 (sulit ditebak)
- Share link = akses penuh (risiko diterima)
- Rate limiting: 100 req/menit per IP
- Sanitasi semua input (Zod + DOMPurify)

### 6.2 Validasi
- Server-side validation (Zod)
- Client-side validation (React Hook Form + Zod)
- SQL injection prevention (Drizzle ORM)
- XSS prevention (React default escaping)

### 6.3 Environment Variables
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Gemini
GEMINI_API_KEY=

# App
NEXT_PUBLIC_APP_URL=
NODE_ENV=
```

---

## 7. Performance Targets

| Metrik | Target |
|--------|--------|
| First Contentful Paint | < 1.5s |
| Largest Contentful Paint | < 2.5s |
| Time to Interactive | < 3.5s |
| Cumulative Layout Shift | < 0.1 |
| Bundle size (initial) | < 200KB gzipped |
| API response time | < 500ms (non-AI) |
| AI recommendation | < 3s (streaming) |

---

## 8. Monitoring & Logging

- **Error tracking:** Sentry
- **Analytics:** Vercel Analytics
- **AI usage:** Custom logging ke Supabase table `ai_usage_logs`
- **Performance:** Lighthouse CI di setiap PR

---

## 9. Deployment

```yaml
# vercel.json
{
  "framework": "nextjs",
  "buildCommand": "pnpm build",
  "devCommand": "pnpm dev",
  "installCommand": "pnpm install",
  "regions": ["sin1"],
  "env": {
    "NODE_ENV": "production"
  }
}
```

**CD/CD Pipeline:**
1. Push ke `main` → Vercel auto-deploy
2. Run Drizzle migration → Supabase
3. Smoke test → Notify Slack
```

---
