import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PERILAKU_KUNCI,
  PROFIL_PEMIMPIN,
} from '../data/master-data.ts';
import {
  checkStep2To3MatrixAlignment,
  getT2IndicatorsForSelection,
} from './matrix-scoring.ts';
import type {
  CrosscheckItem,
  CrosscheckResult,
  JalurMateri,
  PerilakuKunci,
  StatusMateri,
  Step1Data,
  Step2Data,
  Step3Data,
  Step4Data,
  Step5Data,
  ValidationResult,
  WorkshopForm,
} from '../types/form.ts';

export const MAX_ANGGOTA_TIM = 10;
export const MAX_TIK_LENGTH = 500;

export function createBlankForm(overrides?: Partial<WorkshopForm>): WorkshopForm {
  const now = new Date().toISOString();
  const todayDate = now.slice(0, 10);
  const id =
    overrides?.id ||
    (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `form-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);

  return {
    id,
    kode: overrides?.kode ?? '',
    namaMateri: overrides?.namaMateri ?? '',
    jalur: (overrides?.jalur as JalurMateri) ?? 'Inti',
    status: (overrides?.status as StatusMateri) ?? 'Perelevansian',
    alasanHapus: overrides?.alasanHapus ?? '',
    anggotaTim: overrides?.anggotaTim?.length
      ? overrides.anggotaTim
      : [{ nama: '', jemaat: '' }],
    jenjangSasaran: overrides?.jenjangSasaran ?? [],
    profilPeserta: overrides?.profilPeserta ?? '',
    estimasiPeserta: overrides?.estimasiPeserta ?? null,
    deskripsiSingkat: overrides?.deskripsiSingkat ?? '',
    tujuanUmum: overrides?.tujuanUmum ?? '',
    konteksKebutuhan: overrides?.konteksKebutuhan ?? '',
    hasilDiharapkan: overrides?.hasilDiharapkan ?? '',
    sumberRujukan: overrides?.sumberRujukan ?? [],
    kodeKatalog2021: overrides?.kodeKatalog2021 ?? '',
    mandat: overrides?.mandat ?? '',
    gelombang: overrides?.gelombang ?? '',
    outputGelombang: overrides?.outputGelombang ?? '',
    rumahTerlibat: overrides?.rumahTerlibat ?? [],
    bentukKegiatan: overrides?.bentukKegiatan ?? [],
    durasi: overrides?.durasi ?? '',
    limaArea: overrides?.limaArea ?? [],
    tanggalPengisian: overrides?.tanggalPengisian ?? todayDate,
    sesiLokakarya: overrides?.sesiLokakarya ?? '',
    parameterTerkait: overrides?.parameterTerkait ?? [],
    step1: overrides?.step1 ?? { kuId1: null, kuId2: null, kuId3: null },
    step2: overrides?.step2 ?? { karakterId1: null, karakterId2: null, karakterId3: null },
    step3: overrides?.step3 ?? { pkId1: null, pkId2: null, pkId3: null },
    step4: overrides?.step4 ?? {
      sikapSpiritual: '',
      sikapSosial: '',
      pengetahuan: '',
      keterampilan: '',
      aiGenerated: false,
      parameterPerRanah: {},
    },
    step5: overrides?.step5 ?? {
      timPenulis: [
        { peran: 'teologis', nama: '', asal: '' },
        { peran: 'konteks', nama: '', asal: '' },
        { peran: 'pembelajaran', nama: '', asal: '' },
      ],
      narasumber: { keahlian: '', nama: '', asal: '' },
      checklist: {
        ketigaPeranTerisi: false,
        campuranGender: false,
        generasiMuda: false,
        lintasJemaat: false,
        tenagaIntern: false,
      },
      status: 'draft',
      submittedAt: null,
    },
    lastCrosscheck: overrides?.lastCrosscheck ?? null,
    createdAt: overrides?.createdAt ?? now,
    updatedAt: overrides?.updatedAt ?? now,
  };
}

export function getSelectedKuIds(step1: Step1Data): number[] {
  return [step1.kuId1, step1.kuId2, step1.kuId3].filter(
    (id): id is number => typeof id === 'number' && id > 0
  );
}

export function getSelectedKarakterIds(step2: Step2Data): number[] {
  return [step2.karakterId1, step2.karakterId2, step2.karakterId3].filter(
    (id): id is number => typeof id === 'number' && id > 0
  );
}

export function getSelectedPkIds(step3: Step3Data): number[] {
  return [step3.pkId1, step3.pkId2, step3.pkId3].filter(
    (id): id is number => typeof id === 'number' && id > 0
  );
}

export function deriveSelectedProfilIds(step1: Step1Data): number[] {
  const kuIds = getSelectedKuIds(step1);
  const profilSet = new Set<number>();
  for (const kuId of kuIds) {
    const ku = KEMAMPUAN_UTAMA.find((item) => item.id === kuId);
    if (ku) {
      profilSet.add(ku.profilId);
    }
  }
  return Array.from(profilSet).sort((a, b) => a - b);
}

export function getFilteredPerilakuKunci(
  step1: Step1Data,
  includeAll = false
): PerilakuKunci[] {
  const profilIds = deriveSelectedProfilIds(step1);
  if (includeAll || profilIds.length === 0) {
    return PERILAKU_KUNCI;
  }
  return PERILAKU_KUNCI.filter((pk) => profilIds.includes(pk.profilId));
}

export function validateBagian0(form: WorkshopForm): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];

  const validMembers = (form.anggotaTim || []).filter(
    (m) => m.nama.trim().length > 0 && m.jemaat.trim().length > 0
  );
  if (validMembers.length < 1) {
    errors.push({
      field: 'anggotaTim',
      message: 'Minimal 1 anggota tim kerja (nama & jemaat/mupel/lembaga) wajib diisi.',
    });
  }
  if ((form.anggotaTim || []).length > MAX_ANGGOTA_TIM) {
    errors.push({
      field: 'anggotaTim',
      message: `Maksimal ${MAX_ANGGOTA_TIM} anggota tim kerja.`,
    });
  }

  if (!form.kode || form.kode.trim().length === 0) {
    errors.push({ field: 'kode', message: 'Kode modul tidak boleh kosong (contoh: F4).' });
  }

  if (!form.namaMateri || form.namaMateri.trim().length === 0) {
    errors.push({ field: 'namaMateri', message: 'Nama materi tidak boleh kosong.' });
  }

  if (form.status === 'Dihapus' && (!form.alasanHapus || form.alasanHapus.trim().length < 5)) {
    errors.push({
      field: 'alasanHapus',
      message: 'Alasan penghapusan materi wajib diisi (minimal 5 karakter) jika status = Dihapus.',
    });
  }

  return { valid: errors.length === 0, errors };
}

export function validateStep1(step1: Step1Data): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];
  if (!step1.kuId1) {
    errors.push({ field: 'kuId1', message: 'Pilihan 1 (Kemampuan Utama) wajib dipilih.' });
  }
  const ids = getSelectedKuIds(step1);
  if (new Set(ids).size !== ids.length) {
    errors.push({
      field: 'ku',
      message: 'Tidak boleh memilih Kemampuan Utama yang sama lebih dari satu kali.',
    });
  }
  return { valid: errors.length === 0, errors };
}

export function validateStep2(step2: Step2Data): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];
  if (!step2.karakterId1) {
    errors.push({
      field: 'karakterId1',
      message: 'Pilihan 1 (Karakter Kristus) wajib dipilih.',
    });
  }
  const ids = getSelectedKarakterIds(step2);
  if (new Set(ids).size !== ids.length) {
    errors.push({
      field: 'karakter',
      message: 'Tidak boleh memilih Karakter Kristus yang sama lebih dari satu kali.',
    });
  }
  return { valid: errors.length === 0, errors };
}

export function validateStep3(step3: Step3Data, step1?: Step1Data): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];
  if (!step3.pkId1) {
    errors.push({ field: 'pkId1', message: 'Pilihan 1 (Perilaku Kunci) wajib dipilih.' });
  }
  const ids = getSelectedPkIds(step3);
  if (new Set(ids).size !== ids.length) {
    errors.push({
      field: 'pk',
      message: 'Tidak boleh memilih Perilaku Kunci yang sama lebih dari satu kali.',
    });
  }
  if (step1) {
    const allowedProfils = deriveSelectedProfilIds(step1);
    if (allowedProfils.length > 0) {
      const mismatched = ids.filter((id) => {
        const pk = PERILAKU_KUNCI.find((p) => p.id === id);
        return pk && !allowedProfils.includes(pk.profilId);
      });
      if (mismatched.length > 0) {
        errors.push({
          field: 'pk',
          message: `Perilaku Kunci #${mismatched.join(', #')} berada di luar Profil yang dipilih di Langkah 1.`,
        });
      }
    }
  }
  return { valid: errors.length === 0, errors };
}

export function validateStep4(step4: Step4Data): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];
  const fields: Array<{
    key: 'sikapSpiritual' | 'sikapSosial' | 'pengetahuan' | 'keterampilan';
    label: string;
  }> = [
    { key: 'sikapSpiritual', label: 'Sikap Spiritual' },
    { key: 'sikapSosial', label: 'Sikap Sosial' },
    { key: 'pengetahuan', label: 'Pengetahuan' },
    { key: 'keterampilan', label: 'Keterampilan' },
  ];

  for (const { key, label } of fields) {
    const val = (step4[key] || '').trim();
    if (val.length === 0) {
      errors.push({ field: key, message: `TIK ${label} wajib diisi.` });
    } else if (val.length > MAX_TIK_LENGTH) {
      errors.push({
        field: key,
        message: `TIK ${label} melebihi batas maksimal ${MAX_TIK_LENGTH} karakter.`,
      });
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateStep5(step5: Step5Data): ValidationResult {
  const errors: Array<{ field: string; message: string }> = [];
  const filledWriters = (step5.timPenulis || []).filter(
    (w) => w.nama.trim().length > 0 && w.asal.trim().length > 0
  );
  if (filledWriters.length < 1) {
    errors.push({
      field: 'timPenulis',
      message: 'Minimal 1 anggota Tim Penulis (nama & asal jemaat/mupel) wajib diisi.',
    });
  }
  return { valid: errors.length === 0, errors };
}

export function validateStep(stepIndex: number, form: WorkshopForm): ValidationResult {
  switch (stepIndex) {
    case 0:
      return validateBagian0(form);
    case 1:
      return validateStep1(form.step1);
    case 2:
      return validateStep2(form.step2);
    case 3:
      return validateStep3(form.step3, form.step1);
    case 4:
      return validateStep4(form.step4);
    case 5:
      return validateStep5(form.step5);
    default:
      return { valid: true, errors: [] };
  }
}

export function computeStepStatuses(form: WorkshopForm): Array<'completed' | 'incomplete'> {
  if (form.status === 'Dihapus') {
    const s0 = validateBagian0(form).valid ? 'completed' : 'incomplete';
    return [s0, 'incomplete', 'incomplete', 'incomplete', 'incomplete', 'incomplete'];
  }
  return [
    validateBagian0(form).valid ? 'completed' : 'incomplete',
    validateStep1(form.step1).valid ? 'completed' : 'incomplete',
    validateStep2(form.step2).valid ? 'completed' : 'incomplete',
    validateStep3(form.step3, form.step1).valid ? 'completed' : 'incomplete',
    validateStep4(form.step4).valid ? 'completed' : 'incomplete',
    validateStep5(form.step5).valid ? 'completed' : 'incomplete',
  ];
}

export function computeCompletionPercent(form: WorkshopForm): number {
  if (form.status === 'Dihapus') {
    return validateBagian0(form).valid ? 100 : 20;
  }
  const statuses = computeStepStatuses(form);
  const done = statuses.filter((s) => s === 'completed').length;
  return Math.round((done / statuses.length) * 100);
}

/**
 * Deterministic structural crosscheck (runs immediately client/server side without waiting for AI).
 */
export function runStructuralCrosscheck(form: WorkshopForm): CrosscheckResult {
  const checks: CrosscheckItem[] = [];
  let score = 100;

  const kuIds = getSelectedKuIds(form.step1);
  const profilIds = deriveSelectedProfilIds(form.step1);
  const karakterIds = getSelectedKarakterIds(form.step2);
  const pkIds = getSelectedPkIds(form.step3);

  // 1. PK-Profil Match
  if (kuIds.length === 0 || pkIds.length === 0) {
    score -= 20;
    checks.push({
      type: 'pk_profil_match',
      status: 'warning',
      message: 'Langkah 1 (KU) atau Langkah 3 (Perilaku Kunci) belum dilengkapi.',
      suggestion: 'Pilih minimal 1 Kemampuan Utama dan 1 Perilaku Kunci dari profil yang sama.',
    });
  } else {
    const mismatched = pkIds.filter((pkId) => {
      const pk = PERILAKU_KUNCI.find((p) => p.id === pkId);
      return pk && !profilIds.includes(pk.profilId);
    });
    if (mismatched.length === 0) {
      checks.push({
        type: 'pk_profil_match',
        status: 'pass',
        message: `Semua Perilaku Kunci (${pkIds.length}/${pkIds.length}) berasal dari Profil Pemimpin yang dipilih di Langkah 1.`,
        suggestion: null,
      });
    } else {
      score -= 30;
      checks.push({
        type: 'pk_profil_match',
        status: 'fail',
        message: `Perilaku Kunci #${mismatched.join(', #')} tidak berasal dari Profil Langkah 1 (Profil ${profilIds.join(', ')}).`,
        suggestion: 'Ganti Perilaku Kunci agar selaras dengan Profil Pemimpin dari Langkah 1.',
      });
    }
  }

  // 2. Karakter-KU & Matriks L/P/T Alignment
  if (karakterIds.length === 0) {
    score -= 20;
    checks.push({
      type: 'karakter_ku_alignment',
      status: 'warning',
      message: 'Belum ada Karakter Kristus yang dipilih pada Langkah 2.',
      suggestion: 'Pilih 1 hingga 3 Karakter Kristus yang menopang Kemampuan Utama terpilih.',
    });
  } else if (pkIds.length > 0) {
    const matrixAlign = checkStep2To3MatrixAlignment(karakterIds, pkIds);
    if (matrixAlign.status === 'fail') score -= 20;
    else if (matrixAlign.status === 'warning') score -= 8;
    checks.push({
      type: 'karakter_ku_alignment',
      status: matrixAlign.status,
      message: matrixAlign.message,
      suggestion: matrixAlign.suggestion,
    });
  } else {
    checks.push({
      type: 'karakter_ku_alignment',
      status: 'pass',
      message: `${karakterIds.length} Karakter Kristus telah dipilih untuk mendukung ${kuIds.length} Kemampuan Utama.`,
      suggestion: null,
    });
  }

  // 3. TIK Reflection
  const tikCheck = validateStep4(form.step4);
  if (tikCheck.valid) {
    const startsWell =
      form.step4.sikapSpiritual.trim().toLowerCase().startsWith('menghayati') &&
      form.step4.pengetahuan.trim().toLowerCase().startsWith('memahami');

    if (startsWell) {
      checks.push({
        type: 'tik_reflection',
        status: 'pass',
        message: 'Keempat dimensi TIK terisi lengkap dengan kata kerja operasional yang tepat.',
        suggestion: null,
      });
    } else {
      score -= 8;
      checks.push({
        type: 'tik_reflection',
        status: 'warning',
        message: 'Keempat dimensi TIK terisi, namun disarankan memulai dengan kata kerja operasional baku.',
        suggestion:
          'Gunakan awalan "Menghayati..." (Sikap Spiritual), "Melibatkan..." (Sikap Sosial), "Memahami..." (Pengetahuan), dan kata kerja operasional pada Keterampilan.',
      });
    }
  } else {
    score -= 25;
    checks.push({
      type: 'tik_reflection',
      status: 'warning',
      message: `${tikCheck.errors.length} dimensi TIK pada Langkah 4 masih perlu dilengkapi atau diperbaiki.`,
      suggestion: 'Lengkapi keempat dimensi TIK atau gunakan tombol "Generate dengan AI" sebagai draf awal.',
    });
  }

  return {
    overallScore: Math.max(0, Math.min(100, score)),
    checks,
    source: 'structural',
    checkedAt: new Date().toISOString(),
  };
}

export function buildExportPayload(form: WorkshopForm) {
  const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p]));
  const kuIds = getSelectedKuIds(form.step1);
  const karakterIds = getSelectedKarakterIds(form.step2);
  const pkIds = getSelectedPkIds(form.step3);

  return {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    identitas: {
      id: form.id,
      kode: form.kode,
      namaMateri: form.namaMateri,
      jalur: form.jalur,
      statusMateri: form.status,
      alasanHapus: form.alasanHapus || null,
      anggotaTim: form.anggotaTim.filter((a) => a.nama.trim() || a.jemaat.trim()),
    },
    langkah1_kemampuanUtama: kuIds.map((id, idx) => {
      const ku = KEMAMPUAN_UTAMA.find((item) => item.id === id);
      const profil = ku ? profilMap.get(ku.profilId) : undefined;
      return {
        urutan: idx + 1,
        id,
        nama: ku?.nama ?? '',
        profilId: ku?.profilId ?? null,
        profilNama: profil?.nama ?? '',
      };
    }),
    langkah2_karakterKristus: karakterIds.map((id, idx) => {
      const k = KARAKTER_KRISTUS.find((item) => item.id === id);
      return {
        urutan: idx + 1,
        id,
        nama: k?.nama ?? '',
        definisi: k?.definisi ?? '',
      };
    }),
    langkah3_perilakuKunci: pkIds.map((id, idx) => {
      const pk = PERILAKU_KUNCI.find((item) => item.id === id);
      const profil = pk ? profilMap.get(pk.profilId) : undefined;
      return {
        urutan: idx + 1,
        id,
        profilId: pk?.profilId ?? null,
        profilNama: profil?.nama ?? '',
        deskripsi: pk?.deskripsi ?? '',
      };
    }),
    langkah3_indikatorT2: getT2IndicatorsForSelection(pkIds, karakterIds).map((item) => ({
      pkT1Id: item.pkT1Id,
      pkT2Id: item.t2.id,
      relasi: item.tipe,
      karakter: item.karakterNama,
      deskripsi: item.t2.deskripsi,
    })),
    langkah4_tik: {
      sikapSpiritual: form.step4.sikapSpiritual,
      sikapSosial: form.step4.sikapSosial,
      pengetahuan: form.step4.pengetahuan,
      keterampilan: form.step4.keterampilan,
      aiGenerated: form.step4.aiGenerated,
      parameterPerRanah: form.step4.parameterPerRanah ?? {},
    },
    langkah5_timPenulis: {
      timPenulis: form.step5.timPenulis.filter((t) => t.nama.trim() || t.asal.trim()),
      narasumber: form.step5.narasumber.nama.trim() ? form.step5.narasumber : null,
      checklist: form.step5.checklist,
      statusPengajuan: form.step5.status,
      submittedAt: form.step5.submittedAt,
    },
    crosscheck: form.lastCrosscheck ?? runStructuralCrosscheck(form),
    metadata: {
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
    },
  };
}
