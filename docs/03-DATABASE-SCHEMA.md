# Database Schema Document
## Supabase + Drizzle ORM

**Versi:** 1.1.0 (Master Data `draft151226`)
**Tanggal:** 16 Desember 2026

---

## 1. ERD (Entity Relationship Diagram)

```
┌─────────────────┐       ┌─────────────────┐
│ profil_pemimpin │       │ kemampuan_utama │
├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──┐   │ id (PK)         │
│ nama            │   │   │ profil_id (FK)  │──┐
└─────────────────┘   │   │ nama            │  │
                      │   └─────────────────┘  │
                      │                        │
┌──────────────────────────┐
│ kompetensi_fundamental   │ (9 Fundamental)
├──────────────────────────┤
│ id (PK)                  │
│ nama                     │
│ version                  │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐       ┌──────────────────────────┐
│    karakter_kristus      │       │    perilaku_kunci_t2     │ (180 PK T2)
├──────────────────────────┤       ├──────────────────────────┤
│ id (PK)                  │◄──────│ id (PK)                  │
│ fundamental_id (FK)      │       │ karakter_id (FK)         │
│ nama (35 Kompt. Inti)    │       │ deskripsi                │
│ definisi                 │       │ potensi_irisan           │
│ version                  │       │ catatan                  │
└──────────────────────────┘       └────────────┬─────────────┘
                                                │
                                   ┌────────────▼─────────────┐
                                   │  perilaku_kunci_relasi   │ (756 L/P)
                                   ├──────────────────────────┤
                                   │ pk_t1_id (PK, FK)        │
                                   │ pk_t2_id (PK, FK)        │
                                   │ tipe ('L' | 'P')         │
                                   └────────────▲─────────────┘
                                                │
┌─────────────────┐       ┌─────────────────┐   │
│ profil_pemimpin │       │  perilaku_kunci │───┘ (49 PK T1)
├─────────────────┤       ├─────────────────┤
│ id (PK)         │◄──────│ id (PK)         │
│ nama            │       │ profil_id (FK)  │
└─────────────────┘       │ deskripsi       │
                          └─────────────────┘
                      │
                      │   ┌─────────────────┐
                      └───│  form_groups    │
                          ├─────────────────┤
                          │ id (PK, UUID)   │
                          │ kode            │
                          │ nama_materi     │
                          │ jalur           │
                          │ status          │
                          │ alasan_hapus    │
                          │ anggota_tim     │
                          │ created_at      │
                          │ updated_at      │
                          └────────┬────────┘
                                   │
            ┌──────────────────────┼──────────────────────┐
            │                      │                      │
            ▼                      ▼                      ▼
   ┌────────────────┐    ┌────────────────┐    ┌────────────────┐
   │  form_step1    │    │  form_step2    │    │  form_step3    │
   ├────────────────┤    ├────────────────┤    ├────────────────┤
   │ id (PK)        │    │ id (PK)        │    │ id (PK)        │
   │ form_id (FK)   │    │ form_id (FK)   │    │ form_id (FK)   │
   │ ku_id_1 (FK)   │    │ karakter_id_1  │    │ pk_id_1 (FK)   │
   │ ku_id_2 (FK)   │    │ karakter_id_2  │    │ pk_id_2 (FK)   │
   │ ku_id_3 (FK)   │    │ karakter_id_3  │    │ pk_id_3 (FK)   │
   │ ai_score       │    │ ai_score       │    │ ai_score       │
   └────────────────┘    └────────────────┘    └────────────────┘

   ┌────────────────┐    ┌────────────────┐
   │  form_step4    │    │  form_step5    │
   ├────────────────┤    ├────────────────┤
   │ id (PK)        │    │ id (PK)        │
   │ form_id (FK)   │    │ form_id (FK)   │
   │ sikap_spiritual│    │ tim_penulis    │
   │ sikap_sosial   │    │ narasumber     │
   │ pengetahuan    │    │ checklist      │
   │ keterampilan   │    │ submitted_at   │
   │ ai_generated   │    │ status         │
   └────────────────┘    └────────────────┘
```

---

## 2. Drizzle Schema (TypeScript)

```typescript
// src/lib/db/schema.ts
import {
  pgTable,
  uuid,
  varchar,
  text,
  jsonb,
  integer,
  boolean,
  timestamp,
  real,
} from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ============================================
// MASTER DATA (seed dari dokumen GPIB)
// ============================================

export const profilPemimpin = pgTable('profil_pemimpin', {
  id: integer('id').primaryKey(), // 1-7
  nama: varchar('nama', { length: 255 }).notNull(),
});

export const profilPemimpinRelations = relations(profilPemimpin, ({ many }) => ({
  kemampuanUtama: many(kemampuanUtama),
  perilakuKunci: many(perilakuKunci),
}));

export const kemampuanUtama = pgTable('kemampuan_utama', {
  id: integer('id').primaryKey(), // 1-14
  profilId: integer('profil_id')
    .references(() => profilPemimpin.id)
    .notNull(),
  nama: text('nama').notNull(),
});

export const kemampuanUtamaRelations = relations(kemampuanUtama, ({ one }) => ({
  profil: one(profilPemimpin, {
    fields: [kemampuanUtama.profilId],
    references: [profilPemimpin.id],
  }),
}));

export const karakterKristus = pgTable('karakter_kristus', {
  id: integer('id').primaryKey(), // 1-35
  nama: varchar('nama', { length: 100 }).notNull(),
  definisi: text('definisi'),
});

export const perilakuKunci = pgTable('perilaku_kunci', {
  id: integer('id').primaryKey(), // 1-49
  profilId: integer('profil_id')
    .references(() => profilPemimpin.id)
    .notNull(),
  deskripsi: text('deskripsi').notNull(),
});

export const perilakuKunciRelations = relations(perilakuKunci, ({ one }) => ({
  profil: one(profilPemimpin, {
    fields: [perilakuKunci.profilId],
    references: [profilPemimpin.id],
  }),
}));

// ============================================
// FORM SUBMISSION
// ============================================

export const formGroups = pgTable('form_groups', {
  id: uuid('id').defaultRandom().primaryKey(),
  kode: varchar('kode', { length: 20 }).notNull(), // "F4"
  namaMateri: varchar('nama_materi', { length: 255 }).notNull(),
  jalur: varchar('jalur', { length: 50 }).notNull(), // Inti/Kategorial/Fungsional/Area
  status: varchar('status', { length: 50 }).notNull(), // Perelevansian/Baru/Dihapus
  alasanHapus: text('alasan_hapus'),
  anggotaTim: jsonb('anggota_tim').$type<
    Array<{ nama: string; jemaat: string }>
  >(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const formGroupsRelations = relations(formGroups, ({ one }) => ({
  step1: one(formStep1, { fields: [formGroups.id], references: [formStep1.formId] }),
  step2: one(formStep2, { fields: [formGroups.id], references: [formStep2.formId] }),
  step3: one(formStep3, { fields: [formGroups.id], references: [formStep3.formId] }),
  step4: one(formStep4, { fields: [formGroups.id], references: [formStep4.formId] }),
  step5: one(formStep5, { fields: [formGroups.id], references: [formStep5.formId] }),
}));

export const formStep1 = pgTable('form_step1', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id')
    .references(() => formGroups.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  kuId1: integer('ku_id_1').references(() => kemampuanUtama.id),
  kuId2: integer('ku_id_2').references(() => kemampuanUtama.id),
  kuId3: integer('ku_id_3').references(() => kemampuanUtama.id),
  aiScore: jsonb('ai_score').$type<
    Array<{ kuId: number; score: number; reason: string }>
  >(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const formStep2 = pgTable('form_step2', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id')
    .references(() => formGroups.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  karakterId1: integer('karakter_id_1').references(() => karakterKristus.id),
  karakterId2: integer('karakter_id_2').references(() => karakterKristus.id),
  karakterId3: integer('karakter_id_3').references(() => karakterKristus.id),
  aiScore: jsonb('ai_score').$type<
    Array<{ karakterId: number; score: number; reason: string }>
  >(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const formStep3 = pgTable('form_step3', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id')
    .references(() => formGroups.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  pkId1: integer('pk_id_1').references(() => perilakuKunci.id),
  pkId2: integer('pk_id_2').references(() => perilakuKunci.id),
  pkId3: integer('pk_id_3').references(() => perilakuKunci.id),
  aiScore: jsonb('ai_score').$type<
    Array<{ pkId: number; score: number; reason: string }>
  >(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const formStep4 = pgTable('form_step4', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id')
    .references(() => formGroups.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  sikapSpiritual: text('sikap_spiritual'),
  sikapSosial: text('sikap_sosial'),
  pengetahuan: text('pengetahuan'),
  keterampilan: text('keterampilan'),
  aiGenerated: boolean('ai_generated').default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const formStep5 = pgTable('form_step5', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id')
    .references(() => formGroups.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  timPenulis: jsonb('tim_penulis').$type<
    Array<{
      peran: 'teologis' | 'konteks' | 'pembelajaran';
      nama: string;
      asal: string;
    }>
  >(),
  narasumber: jsonb('narasumber').$type<{
    keahlian: string;
    nama: string;
    asal: string;
  } | null>(),
  checklist: jsonb('checklist').$type<{
    ketigaPeranTerisi: boolean;
    campuranGender: boolean;
    generasiMuda: boolean;
    lintasJemaat: boolean;
    tenagaIntern: boolean;
  }>(),
  status: varchar('status', { length: 20 }).default('draft'), // draft/submitted
  submittedAt: timestamp('submitted_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================
// AI USAGE LOGS
// ============================================

export const aiUsageLogs = pgTable('ai_usage_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  formId: uuid('form_id'),
  tipe: varchar('tipe', { length: 50 }).notNull(), // recommend/crosscheck/generate-tik
  inputHash: varchar('input_hash', { length: 64 }),
  outputTokens: integer('output_tokens'),
  latencyMs: integer('latency_ms'),
  cached: boolean('cached').default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
```

---

## 3. SQL Migration (Supabase)

```sql
-- Master Data Resmi (Excel draft151226)
-- Lihat supabase/migrations/003_excel_master_and_t2.sql untuk DDL lengkap:
-- - kompetensi_fundamental (9)
-- - karakter_kristus (35 Kompetensi Inti + fundamental_id + version)
-- - perilaku_kunci (49 PK Tabel 1 + version)
-- - perilaku_kunci_t2 (180 PK Tabel 2 + potensi_irisan + catatan + version)
-- - perilaku_kunci_relasi (756 tautan L=Langsung, P=Penunjang; T=Tidak Langsung implisit)
-- - form_groups: kolom opsional Kelompok B-F (002_add_bagian0_context.sql) & parameter_terkait
-- - form_step4: parameter_per_ranah (JSONB P1-P7)

-- Migrations:
-- 001_initial.sql
-- 002_add_bagian0_context.sql
-- 003_excel_master_and_t2.sql

-- Enable UUID
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Master data tables
CREATE TABLE profil_pemimpin (
  id INTEGER PRIMARY KEY,
  nama VARCHAR(255) NOT NULL
);

CREATE TABLE kemampuan_utama (
  id INTEGER PRIMARY KEY,
  profil_id INTEGER NOT NULL REFERENCES profil_pemimpin(id),
  nama TEXT NOT NULL
);

CREATE TABLE karakter_kristus (
  id INTEGER PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  definisi TEXT
);

CREATE TABLE perilaku_kunci (
  id INTEGER PRIMARY KEY,
  profil_id INTEGER NOT NULL REFERENCES profil_pemimpin(id),
  deskripsi TEXT NOT NULL
);

-- Form tables
CREATE TABLE form_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kode VARCHAR(20) NOT NULL,
  nama_materi VARCHAR(255) NOT NULL,
  jalur VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  alasan_hapus TEXT,
  anggota_tim JSONB,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE form_step1 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES form_groups(id) ON DELETE CASCADE UNIQUE,
  ku_id_1 INTEGER REFERENCES kemampuan_utama(id),
  ku_id_2 INTEGER REFERENCES kemampuan_utama(id),
  ku_id_3 INTEGER REFERENCES kemampuan_utama(id),
  ai_score JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE form_step2 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES form_groups(id) ON DELETE CASCADE UNIQUE,
  karakter_id_1 INTEGER REFERENCES karakter_kristus(id),
  karakter_id_2 INTEGER REFERENCES karakter_kristus(id),
  karakter_id_3 INTEGER REFERENCES karakter_kristus(id),
  ai_score JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE form_step3 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES form_groups(id) ON DELETE CASCADE UNIQUE,
  pk_id_1 INTEGER REFERENCES perilaku_kunci(id),
  pk_id_2 INTEGER REFERENCES perilaku_kunci(id),
  pk_id_3 INTEGER REFERENCES perilaku_kunci(id),
  ai_score JSONB,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE form_step4 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES form_groups(id) ON DELETE CASCADE UNIQUE,
  sikap_spiritual TEXT,
  sikap_sosial TEXT,
  pengetahuan TEXT,
  keterampilan TEXT,
  ai_generated BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE form_step5 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES form_groups(id) ON DELETE CASCADE UNIQUE,
  tim_penulis JSONB,
  narasumber JSONB,
  checklist JSONB,
  status VARCHAR(20) DEFAULT 'draft',
  submitted_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID,
  tipe VARCHAR(50) NOT NULL,
  input_hash VARCHAR(64),
  output_tokens INTEGER,
  latency_ms INTEGER,
  cached BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_ku_profil ON kemampuan_utama(profil_id);
CREATE INDEX idx_pk_profil ON perilaku_kunci(profil_id);
CREATE INDEX idx_form_created ON form_groups(created_at);
CREATE INDEX idx_ai_logs_created ON ai_usage_logs(created_at);

-- Realtime enabled
ALTER PUBLICATION supabase_realtime ADD TABLE form_groups;
ALTER PUBLICATION supabase_realtime ADD TABLE form_step1;
ALTER PUBLICATION supabase_realtime ADD TABLE form_step2;
ALTER PUBLICATION supabase_realtime ADD TABLE form_step3;
ALTER PUBLICATION supabase_realtime ADD TABLE form_step4;
ALTER PUBLICATION supabase_realtime ADD TABLE form_step5;
```

---

## 4. Seed Data

```typescript
// src/lib/db/seed.ts
import { db } from './index';
import { profilPemimpin, kemampuanUtama, karakterKristus, perilakuKunci } from './schema';

async function seed() {
  // 7 Profil Pemimpin
  await db.insert(profilPemimpin).values([
    { id: 1, nama: 'Pemimpin yang bergantung pada kedaulatan Allah' },
    { id: 2, nama: 'Pemimpin yang etis, mengayomi, dan berkualitas dalam penatalayanan' },
    { id: 3, nama: 'Pemimpin yang tanggap terhadap perubahan zaman' },
    { id: 4, nama: 'Pemimpin yang kolaboratif dan inklusif' },
    { id: 5, nama: 'Pemimpin yang responsif terhadap perkembangan teknologi dan persoalan ekologis' },
    { id: 6, nama: 'Pemimpin yang visioner dan tangguh' },
    { id: 7, nama: 'Pemimpin yang diutus untuk bersaksi dan melayani' },
  ]);

  // 14 Kemampuan Utama
  await db.insert(kemampuanUtama).values([
    { id: 1, profilId: 1, nama: 'Memimpin dengan kerendahan hati, kejujuran etis, dan berpijak pada kebenaran.' },
    { id: 2, profilId: 1, nama: 'Meneladani karakter Kristus yang melayani sebagai dasar seluruh tindakan kepemimpinannya, baik di ruang pribadi, keluarga, maupun publik.' },
    { id: 3, profilId: 2, nama: 'Merangkul seluruh warga jemaat dari berbagai kelompok usia secara inklusif dalam keadilan dan kesetaraan.' },
    { id: 4, profilId: 2, nama: 'Mewujudkan keadilan dan pemulihan kehidupan dalam integritas untuk menghadirkan kesejahteraan etis.' },
    { id: 5, profilId: 3, nama: 'Menghadirkan pelayanan yang adaptif dengan semangat transformatif.' },
    { id: 6, profilId: 3, nama: 'Berinovasi dan mengembangkan pembelajaran yang kontekstual, termasuk bagi generasi muda, dalam rangka kehidupan yang memulihkan.' },
    { id: 7, profilId: 4, nama: 'Menjunjung tinggi peran kepemimpinan kolaboratif dengan tata kelola yang jelas dan transparan.' },
    { id: 8, profilId: 4, nama: 'Memfasilitasi peran berbagai kelompok, termasuk perempuan, anak, generasi muda, dan penyandang disabilitas, untuk berkontribusi secara kolaboratif.' },
    { id: 9, profilId: 5, nama: 'Merespons era digital secara tepat melalui integrasi tekno-teologis untuk mewujudkan keadilan ekologis-sistemik dalam relasionalitas dengan sesama ciptaan.' },
    { id: 10, profilId: 5, nama: 'Mengembangkan tata kelola untuk menjawab krisis lingkungan dan penggunaan teknologi yang destruktif.' },
    { id: 11, profilId: 6, nama: 'Membentuk kader kepemimpinan generasi muda sejak dari keluarga.' },
    { id: 12, profilId: 6, nama: 'Menyiapkan generasi tangguh yang visioner dan memiliki resiliensi untuk mewujudkan pelayanan yang misioner dan ekumenis dalam konteks pribadi, keluarga, gereja, serta masyarakat.' },
    { id: 13, profilId: 7, nama: 'Menghadirkan kesaksian iman di tempat kerja, masyarakat, dan bangsa, serta membangun kerja sama ekumenis dan lintas agama.' },
    { id: 14, profilId: 7, nama: 'Menghidupi diakonia yang memberdayakan serta menyuarakan keadilan bagi yang tertindas secara profetis.' },
  ]);

  // 35 Karakter Kristus (contoh sebagian)
  await db.insert(karakterKristus).values([
    { id: 1, nama: 'Spiritualitas', definisi: 'Mengaku imannya kepada Yesus Kristus...' },
    { id: 2, nama: 'Kebijaksanaan', definisi: 'Mengenali kehendak Allah...' },
    // ... (lanjutkan sampai 35)
  ]);

  // 49 Perilaku Kunci (contoh sebagian)
  await db.insert(perilakuKunci).values([
    { id: 1, profilId: 1, deskripsi: 'Menyediakan waktu secara teratur untuk berdoa, membaca dan merenungkan Firman Tuhan...' },
    { id: 2, profilId: 1, deskripsi: 'Mengandalkan kehendak dan kedaulatan Allah dalam mengambil keputusan...' },
    // ... (lanjutkan sampai 49)
  ]);

  console.log('✅ Seed completed');
}

seed().catch(console.error);
```

---

## 5. Konvensi Penamaan

| Objek | Konvensi | Contoh |
|-------|----------|--------|
| Tabel | snake_case, plural | `form_groups` |
| Kolom | snake_case | `nama_materi` |
| Primary Key | `id` | `id` |
| Foreign Key | `{referensi}_id` | `form_id` |
| Timestamp | `*_at` | `created_at` |
| Boolean | prefix `is_` atau `has_` | `ai_generated` |
| JSON | snake_case | `anggota_tim` |

---

## 6. Backup & Recovery

- **Supabase automatic backup:** harian, retensi 7 hari
- **Point-in-time recovery:** enabled
- **Export manual:** mingguan ke S3
- **RPO (Recovery Point Objective):** 1 jam
- **RTO (Recovery Time Objective):** 4 jam
```

---
