# API Specification
## REST API Endpoints

**Base URL:** `/api`
**Versi:** 1.0.0
**Format:** JSON

---

## 1. Konvensi Umum

### 1.1 Response Format
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "timestamp": "2026-12-15T10:30:00Z",
    "requestId": "abc123"
  }
}
```

### 1.2 Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Kode modul tidak boleh kosong",
    "details": [
      { "field": "kode", "message": "Required" }
    ]
  }
}
```

### 1.3 HTTP Status Codes
| Code | Arti |
|------|------|
| 200 | OK |
| 201 | Created |
| 400 | Bad Request (validation error) |
| 404 | Not Found |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |

---

## 2. Endpoints

### 2.1 Form Groups

#### `POST /api/form`
Buat form baru.

**Request:**
```json
{
  "kode": "F4",
  "namaMateri": "Pemendetaan",
  "jalur": "Fungsional",
  "status": "Perelevansian",
  "anggotaTim": [
    { "nama": "Pdt. Nitis", "jemaat": "Ketua Umum MS XXII" }
  ]
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "kode": "F4",
    "namaMateri": "Pemendetaan",
    "jalur": "Fungsional",
    "status": "Perelevansian",
    "anggotaTim": [...],
    "createdAt": "2026-12-15T10:30:00Z"
  }
}
```

#### `GET /api/form/[formId]`
Ambil data form lengkap (semua langkah).

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "...",
    "kode": "F4",
    "namaMateri": "Pemendetaan",
    "jalur": "Fungsional",
    "status": "Perelevansian",
    "anggotaTim": [...],
    "step1": {
      "kuId1": 2,
      "kuId2": 3,
      "kuId3": 12,
      "aiScore": [...]
    },
    "step2": { ... },
    "step3": { ... },
    "step4": { ... },
    "step5": { ... }
  }
}
```

#### `PUT /api/form/[formId]`
Update data form (partial update).

**Request:**
```json
{
  "step": 1,
  "data": {
    "kuId1": 2,
    "kuId2": 3,
    "kuId3": 12
  }
}
```

#### `DELETE /api/form/[formId]`
Hapus form (soft delete).

---

### 2.2 Master Data

#### `GET /api/master/profil`
Daftar 7 Profil Pemimpin.

#### `GET /api/master/kemampuan-utama?profilId=1`
Daftar Kemampuan Utama, filter by profil.

#### `GET /api/master/karakter`
Daftar 35 Karakter Kristus.

#### `GET /api/master/perilaku-kunci?profilId=1`
Daftar Perilaku Kunci, filter by profil.

---

### 2.3 AI Endpoints

#### `POST /api/ai/recommend`
Mendapatkan rekomendasi AI untuk Langkah 1, 2, atau 3.

**Request (Langkah 1):**
```json
{
  "step": 1,
  "context": {
    "kodeMateri": "F4",
    "namaMateri": "Pemendetaan",
    "jalur": "Fungsional",
    "deskripsiMateri": "Materi untuk pendeta dalam berbagai jenjang..."
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "recommendations": [
      {
        "rank": 1,
        "id": 2,
        "nama": "Meneladani karakter Kristus yang melayani...",
        "profilId": 1,
        "profilNama": "Pemimpin yang bergantung pada kedaulatan Allah",
        "score": 95,
        "reason": "Materi Pemendetaan memerlukan dasar pelayanan yang meneladani Kristus, terutama untuk pendeta dalam jenjang Pra-Vikariat hingga Purnabakti."
      },
      {
        "rank": 2,
        "id": 3,
        "nama": "Merangkul seluruh warga jemaat...",
        "profilId": 2,
        "score": 87,
        "reason": "Pendeta perlu merangkul warga jemaat secara inklusif dalam pelayanan pemendetaan."
      },
      {
        "rank": 3,
        "id": 12,
        "nama": "Menyiapkan generasi tangguh yang visioner...",
        "profilId": 6,
        "score": 82,
        "reason": "Pemendetaan mencakup persiapan generasi penerus pelayanan."
      }
    ],
    "cached": false,
    "latencyMs": 2340
  }
}
```

**Request (Langkah 2):**
```json
{
  "step": 2,
  "context": {
    "kuIds": [2, 3, 12]
  }
}
```

**Request (Langkah 3):**
```json
{
  "step": 3,
  "context": {
    "profilIds": [1, 2, 6],
    "kuIds": [2, 3, 12],
    "karakterIds": [1, 31, 6]
  }
}
```

#### `POST /api/ai/crosscheck`
Validasi konsistensi antar-langkah.

**Request:**
```json
{
  "formId": "550e8400-...",
  "step1": { "kuIds": [2, 3, 12] },
  "step2": { "karakterIds": [1, 31, 6] },
  "step3": { "pkIds": [2, 8, 40] },
  "step4": {
    "sikapSpiritual": "Menghayati panggilan...",
    "sikapSosial": "Melibatkan seluruh...",
    "pengetahuan": "Memahami teologi...",
    "keterampilan": "Menyusun program..."
  }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "overallScore": 88,
    "checks": [
      {
        "type": "pk_profil_match",
        "status": "pass",
        "message": "Semua PK berasal dari profil yang dipilih di Langkah 1"
      },
      {
        "type": "karakter_ku_alignment",
        "status": "pass",
        "message": "Karakter Kristus mendukung KU yang dipilih"
      },
      {
        "type": "tik_reflection",
        "status": "warning",
        "message": "TIK Keterampilan belum secara eksplisit menyebutkan regenerasi (PK 41)",
        "suggestion": "Tambahkan frasa 'regenerasi kepemimpinan' pada TIK Keterampilan"
      }
    ]
  }
}
```

#### `POST /api/ai/generate-tik`
Auto-fill Langkah 4.

**Request:**
```json
{
  "step1": { "kuIds": [2, 3, 12] },
  "step2": { "karakterIds": [1, 31, 6] },
  "step3": { "pkIds": [2, 8, 40] }
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "sikapSpiritual": "Menghayati panggilan pemendetaan sebagai wujud ketaatan dan ketergantungan mutlak pada kedaulatan Allah, serta meneladani karakter Kristus yang melayani dengan penuh spiritualitas dan ketekunan.",
    "sikapSosial": "Melibatkan dan merangkul seluruh warga jemaat secara inklusif, adil, dan penuh hormat, serta secara aktif mendengarkan aspirasi mereka dan membuka ruang bagi generasi muda untuk berkembang.",
    "pengetahuan": "Memahami teologi dan makna pemendetaan, visi pelayanan yang misioner dan ekumenis, serta prinsip-prinsip kepemimpinan yang adaptif, etis, dan tangguh dalam menghadapi perubahan zaman.",
    "keterampilan": "Menyusun dan melaksanakan keputusan pelayanan yang berpusat pada kehendak Allah, serta merancang program pendampingan dan regenerasi kepemimpinan generasi muda secara nyata di jemaat."
  }
}
```

---

### 2.4 Export

#### `POST /api/export/pdf`
Generate PDF form.

**Request:**
```json
{
  "formId": "550e8400-...",
  "includeExamples": false
}
```

**Response (200):**
```
Content-Type: application/pdf
Content-Disposition: attachment; filename="form-F4-Pemendetaan.pdf"
```

#### `GET /api/export/json/[formId]`
Export form sebagai JSON.

---

## 3. Rate Limiting

| Endpoint | Limit |
|----------|-------|
| `/api/form/*` | 100 req/menit/IP |
| `/api/ai/*` | 20 req/menit/IP |
| `/api/master/*` | 500 req/menit/IP |
| `/api/export/*` | 10 req/menit/IP |

---

## 4. Realtime (Supabase)

### 4.1 Channel: `form:{formId}`
Subscribe untuk perubahan real-time.

**Events:**
- `form_updated` – data form berubah
- `step1_updated` – Langkah 1 berubah
- `step2_updated` – Langkah 2 berubah
- `step3_updated` – Langkah 3 berubah
- `step4_updated` – Langkah 4 berubah
- `step5_updated` – Langkah 5 berubah

**Payload:**
```json
{
  "event": "step1_updated",
  "formId": "550e8400-...",
  "data": {
    "kuId1": 2,
    "kuId2": 3,
    "kuId3": 12
  },
  "changedBy": "user-abc",
  "timestamp": "2026-12-15T10:30:00Z"
}
```

---

## 5. Contoh Penggunaan (cURL)

### Buat form baru
```bash
curl -X POST https://form-bina.gpib.id/api/form \
  -H "Content-Type: application/json" \
  -d '{
    "kode": "F4",
    "namaMateri": "Pemendetaan",
    "jalur": "Fungsional",
    "status": "Perelevansian",
    "anggotaTim": [
      {"nama": "Pdt. Nitis", "jemaat": "MS XXII"}
    ]
  }'
```

### Dapatkan rekomendasi AI
```bash
curl -X POST https://form-bina.gpib.id/api/ai/recommend \
  -H "Content-Type: application/json" \
  -d '{
    "step": 1,
    "context": {
      "kodeMateri": "F4",
      "namaMateri": "Pemendetaan",
      "jalur": "Fungsional"
    }
  }'
```
```

---
