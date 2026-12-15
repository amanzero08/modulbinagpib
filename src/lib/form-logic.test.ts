import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExportPayload,
  computeCompletionPercent,
  createBlankForm,
  deriveSelectedProfilIds,
  getFilteredPerilakuKunci,
  MAX_ANGGOTA_TIM,
  MAX_TIK_LENGTH,
  runStructuralCrosscheck,
  validateBagian0,
  validateStep1,
  validateStep2,
  validateStep3,
  validateStep4,
  validateStep5,
} from './form-logic';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PERILAKU_KUNCI,
  PROFIL_PEMIMPIN,
  SEED_FORMS,
} from '../data/master-data';

test('master data matches PKUPPG III counts (7 profil, 14 KU, 35 karakter, 49 PK)', () => {
  assert.equal(PROFIL_PEMIMPIN.length, 7);
  assert.equal(KEMAMPUAN_UTAMA.length, 14);
  assert.equal(KARAKTER_KRISTUS.length, 35);
  assert.equal(PERILAKU_KUNCI.length, 49);
});

test('validateBagian0 enforces required fields and alasanHapus when status is Dihapus', () => {
  const emptyForm = createBlankForm();
  const emptyResult = validateBagian0(emptyForm);
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.some((e) => e.field === 'anggotaTim'));
  assert.ok(emptyResult.errors.some((e) => e.field === 'kode'));
  assert.ok(emptyResult.errors.some((e) => e.field === 'namaMateri'));

  const deletedMissingReason = createBlankForm({
    kode: 'A2',
    namaMateri: 'Materi Lama',
    status: 'Dihapus',
    alasanHapus: '',
    anggotaTim: [{ nama: 'Pdt. Budi', jemaat: 'GPIB Sion' }],
  });
  assert.equal(validateBagian0(deletedMissingReason).valid, false);
  assert.ok(
    validateBagian0(deletedMissingReason).errors.some((e) => e.field === 'alasanHapus')
  );

  const deletedValid = {
    ...deletedMissingReason,
    alasanHapus: 'Materi telah digabung ke modul inti PKUPPG III.',
  };
  assert.equal(validateBagian0(deletedValid).valid, true);
  assert.equal(computeCompletionPercent(deletedValid), 100);
});

test('validateBagian0 enforces max 10 anggota tim', () => {
  const tooMany = createBlankForm({
    kode: 'K1',
    namaMateri: 'Pembinaan PA',
    anggotaTim: Array.from({ length: MAX_ANGGOTA_TIM + 1 }, (_, i) => ({
      nama: `Peserta ${i + 1}`,
      jemaat: 'GPIB Immanuel',
    })),
  });
  const res = validateBagian0(tooMany);
  assert.equal(res.valid, false);
  assert.ok(res.errors.some((e) => e.field === 'anggotaTim'));
});

test('Step 1 derives profil IDs accurately and rejects duplicate KU selections', () => {
  assert.equal(validateStep1({ kuId1: null, kuId2: null, kuId3: null }).valid, false);
  assert.equal(validateStep1({ kuId1: 2, kuId2: 2, kuId3: null }).valid, false);
  assert.equal(validateStep1({ kuId1: 2, kuId2: 3, kuId3: 12 }).valid, true);

  const profilIds = deriveSelectedProfilIds({ kuId1: 2, kuId2: 3, kuId3: 12 });
  assert.deepEqual(profilIds, [1, 2, 6]);
});

test('Step 2 rejects duplicate Karakter Kristus and requires Pilihan 1', () => {
  assert.equal(validateStep2({ karakterId1: null, karakterId2: 2, karakterId3: null }).valid, false);
  assert.equal(validateStep2({ karakterId1: 1, karakterId2: 1, karakterId3: null }).valid, false);
  assert.equal(validateStep2({ karakterId1: 1, karakterId2: 31, karakterId3: 6 }).valid, true);
});

test('Step 3 filters PK by Step 1 profils and catches out-of-profil PK mismatches', () => {
  const step1 = { kuId1: 2, kuId2: null, kuId3: null }; // Profil 1 only
  const filtered = getFilteredPerilakuKunci(step1);
  assert.equal(filtered.length, 7);
  assert.ok(filtered.every((pk) => pk.profilId === 1));

  // PK #8 belongs to Profil 2 — must fail validation against Step 1 (Profil 1)
  const mismatch = validateStep3({ pkId1: 8, pkId2: null, pkId3: null }, step1);
  assert.equal(mismatch.valid, false);

  // PK #2 belongs to Profil 1 — must pass
  const matched = validateStep3({ pkId1: 2, pkId2: 4, pkId3: null }, step1);
  assert.equal(matched.valid, true);
});

test('Step 4 validates all 4 TIK dimensions and enforces 500-char limit', () => {
  const validStep4 = validateStep4({
    sikapSpiritual: 'Menghayati panggilan pelayanan dengan rendah hati.',
    sikapSosial: 'Melibatkan warga jemaat secara inklusif.',
    pengetahuan: 'Memahami prinsip kepemimpinan PKUPPG III.',
    keterampilan: 'Menyusun rencana pembinaan jemaat.',
    aiGenerated: false,
  });
  assert.equal(validStep4.valid, true);

  const tooLong = validateStep4({
    sikapSpiritual: 'A'.repeat(MAX_TIK_LENGTH + 1),
    sikapSosial: 'Melibatkan warga jemaat.',
    pengetahuan: 'Memahami teologi.',
    keterampilan: 'Menyusun program.',
    aiGenerated: false,
  });
  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.some((e) => e.field === 'sikapSpiritual'));
});

test('Step 5 requires at least 1 Tim Penulis', () => {
  const emptyStep5 = createBlankForm().step5;
  assert.equal(validateStep5(emptyStep5).valid, false);

  const filled = {
    ...emptyStep5,
    timPenulis: [
      { peran: 'teologis' as const, nama: 'Pdt. Maria', asal: 'GPIB Sion' },
      { peran: 'konteks' as const, nama: '', asal: '' },
      { peran: 'pembelajaran' as const, nama: '', asal: '' },
    ],
  };
  assert.equal(validateStep5(filled).valid, true);
});

test('runStructuralCrosscheck scores coherent seed form highly and flags PK-Profil mismatch', () => {
  const seed = SEED_FORMS[0];
  const goodCheck = runStructuralCrosscheck(seed);
  assert.ok(goodCheck.overallScore >= 90);
  assert.ok(goodCheck.checks.every((c) => c.status === 'pass'));

  const broken = {
    ...seed,
    step3: { pkId1: 29, pkId2: null, pkId3: null }, // Profil 5, not in [1,2,6]
  };
  const badCheck = runStructuralCrosscheck(broken);
  assert.ok(badCheck.overallScore < 80);
  assert.ok(
    badCheck.checks.some((c) => c.type === 'pk_profil_match' && c.status === 'fail')
  );
});

test('buildExportPayload serializes complete structured GPIB JSON export', () => {
  const payload = buildExportPayload(SEED_FORMS[0]);
  assert.equal(payload.identitas.kode, 'F4');
  assert.equal(payload.langkah1_kemampuanUtama.length, 3);
  assert.equal(payload.langkah2_karakterKristus.length, 3);
  assert.equal(payload.langkah3_perilakuKunci.length, 3);
  assert.ok(payload.langkah4_tik.sikapSpiritual.length > 0);
  assert.equal(payload.langkah5_timPenulis.timPenulis.length, 3);
});
