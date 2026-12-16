import React, { useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Info,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  BENTUK_KEGIATAN_OPTIONS,
  GELOMBANG_OPTIONS,
  JENJANG_SASARAN_BY_JALUR,
  LIMA_AREA_OPTIONS,
  OUTPUT_GELOMBANG_OPTIONS,
  PERTANYAAN_POKOK_BY_JALUR,
  RUMAH_TERLIBAT_OPTIONS,
  SUMBER_RUJUKAN_OPTIONS,
} from '../../data/master-data.ts';
import {
  getCachedSuggestion,
  setCachedSuggestion,
} from '../../lib/ai-cache.ts';
import { MAX_ANGGOTA_TIM } from '../../lib/form-logic.ts';
import { findModul } from '../../lib/modul-lookup.ts';
import type { JalurMateri, StatusMateri, WorkshopForm } from '../../types/form.ts';
import { AiSuggestionCard, type SuggestionFieldEntry } from '../AiSuggestionCard.tsx';
import type { Bagian0SuggestResponse } from '../Bagian0AiModal.tsx';

interface Bagian0FormProps {
  form: WorkshopForm;
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
  onArchiveDeleted?: () => void;
}

const JALUR_OPTIONS: Array<{ value: JalurMateri; desc: string }> = [
  { value: 'Inti', desc: 'Materi dasar pembinaan seluruh warga GPIB' },
  { value: 'Kategorial', desc: 'Pelkat PA, PT, GP, PKP, PKB, dan PKLU' },
  { value: 'Fungsional', desc: 'Pendeta, Presbiter, Pengurus Pelkat, dan Komisi' },
  { value: 'Area', desc: 'Kontekstual wilayah pelayanan dan mupel' },
];

const STATUS_OPTIONS: Array<{ value: StatusMateri; desc: string }> = [
  { value: 'Perelevansian', desc: 'Pemutakhiran materi katalog 2021 ke PKUPPG III' },
  { value: 'Baru', desc: 'Usulan materi bina baru sesuai kebutuhan zaman' },
  { value: 'Dihapus', desc: 'Dihentikan / digabung (form berhenti di Bagian 0)' },
];

function toggleArrayItem(items: string[] | undefined, value: string): string[] {
  const current = items ?? [];
  return current.includes(value)
    ? current.filter((item) => item !== value)
    : [...current, value];
}

export const Bagian0Form: React.FC<Bagian0FormProps> = ({
  form,
  onChange,
  onArchiveDeleted,
}) => {
  const [showOptionalContext, setShowOptionalContext] = useState(false);

  const filledOptionalCount = [
    (form.jenjangSasaran?.length ?? 0) > 0,
    Boolean(form.profilPeserta?.trim()),
    typeof form.estimasiPeserta === 'number' && form.estimasiPeserta > 0,
    (form.sumberRujukan?.length ?? 0) > 0,
    Boolean(form.kodeKatalog2021?.trim()),
    Boolean(form.mandat?.trim()),
    Boolean(form.gelombang),
    Boolean(form.outputGelombang),
    (form.rumahTerlibat?.length ?? 0) > 0,
    (form.bentukKegiatan?.length ?? 0) > 0,
    Boolean(form.durasi?.trim()),
    (form.limaArea?.length ?? 0) > 0,
  ].filter(Boolean).length;

  const jenjangOptions = JENJANG_SASARAN_BY_JALUR[form.jalur] ?? [];
  const pertanyaanPokok = PERTANYAAN_POKOK_BY_JALUR[form.jalur];
  const hasNamaMateri = form.namaMateri.trim().length > 0;

  const [previewB, setPreviewB] = useState<SuggestionFieldEntry[] | null>(null);
  const [previewBError, setPreviewBError] = useState<string | null>(null);
  const [previewC, setPreviewC] = useState<SuggestionFieldEntry[] | null>(null);
  const [loadingC, setLoadingC] = useState(false);
  const [errorC, setErrorC] = useState<string | null>(null);
  const [previewD, setPreviewD] = useState<SuggestionFieldEntry[] | null>(null);
  const [previewDError, setPreviewDError] = useState<string | null>(null);
  const [previewE, setPreviewE] = useState<SuggestionFieldEntry[] | null>(null);
  const [previewEError, setPreviewEError] = useState<string | null>(null);

  const fetchSuggestKelompokC = async (bypassCache = false) => {
    if (!bypassCache) {
      const cached = getCachedSuggestion<Bagian0SuggestResponse>(
        form.kode,
        form.namaMateri,
        form.jalur
      );
      if (cached?.kelompokC) {
        return cached;
      }
    }

    const res = await fetch('/api/ai/suggest-bagian0', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        formId: form.id,
        kode: form.kode,
        namaMateri: form.namaMateri,
        jalur: form.jalur,
        status: form.status,
        jenjangSasaran: form.jenjangSasaran,
        mode: 'C',
        bypassCache,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json?.error?.message || 'Gagal mengambil saran AI.');
    }
    const payload = json.data as Bagian0SuggestResponse;
    if (payload.kelompokC) {
      setCachedSuggestion(form.kode, form.namaMateri, form.jalur, payload);
    }
    return payload;
  };

  const handleSuggestLookupGroup = (group: 'B' | 'D' | 'E') => {
    if (!hasNamaMateri) return;
    setShowOptionalContext(true);
    const modulRef = findModul(form.kode, form.namaMateri);
    if (group === 'B') {
      if (!modulRef) {
        setPreviewB(null);
        setPreviewBError('Tidak ada modul referensi yang cocok untuk kode/nama materi ini.');
        return;
      }
      setPreviewBError(null);
      setPreviewB([
        { key: 'jenjangSasaran', label: 'Jenjang Sasaran', value: modulRef.jenjangSasaran },
      ]);
    } else if (group === 'D') {
      if (!modulRef) {
        setPreviewD(null);
        setPreviewDError('Tidak ada modul referensi yang cocok untuk kode/nama materi ini.');
        return;
      }
      setPreviewDError(null);
      setPreviewD([
        { key: 'sumberRujukan', label: 'Sumber Rujukan', value: modulRef.sumberRujukan },
        { key: 'mandat', label: 'Mandat', value: modulRef.mandat },
        { key: 'gelombang', label: 'Gelombang', value: modulRef.gelombang },
        { key: 'outputGelombang', label: 'Output Gelombang', value: modulRef.outputGelombang },
      ]);
    } else if (group === 'E') {
      if (!modulRef) {
        setPreviewE(null);
        setPreviewEError('Tidak ada modul referensi yang cocok untuk kode/nama materi ini.');
        return;
      }
      setPreviewEError(null);
      setPreviewE([
        { key: 'rumahTerlibat', label: 'Rumah Terlibat', value: modulRef.rumahUtama },
        { key: 'bentukKegiatan', label: 'Bentuk Kegiatan', value: modulRef.bentukKegiatan },
        { key: 'limaArea', label: 'Lima Area Pelayanan', value: modulRef.limaArea },
        {
          key: 'durasi',
          label: 'Durasi',
          value: `${Math.max(1, Math.ceil(modulRef.materiContoh.length / 4))} sesi @ 90 menit`,
        },
      ]);
    }
  };

  const handleSuggestKelompokC = async (bypassCache = false) => {
    if (!hasNamaMateri) return;
    setShowOptionalContext(true);
    setLoadingC(true);
    setErrorC(null);
    try {
      const payload = await fetchSuggestKelompokC(bypassCache);
      if (payload.kelompokC) {
        setPreviewC([
          {
            key: 'deskripsiSingkat',
            label: 'Deskripsi Singkat',
            value: payload.kelompokC.deskripsiSingkat,
          },
          { key: 'tujuanUmum', label: 'Tujuan Umum', value: payload.kelompokC.tujuanUmum },
          {
            key: 'konteksKebutuhan',
            label: 'Konteks Kebutuhan',
            value: payload.kelompokC.konteksKebutuhan,
          },
          {
            key: 'hasilDiharapkan',
            label: 'Hasil Diharapkan',
            value: payload.kelompokC.hasilDiharapkan,
          },
        ]);
      } else {
        setPreviewC(null);
        setErrorC(payload.kelompokCError || 'AI sedang sibuk, silakan coba lagi.');
      }
    } catch (err) {
      setPreviewC(null);
      setErrorC(err instanceof Error ? err.message : 'AI sedang sibuk, silakan coba lagi.');
    } finally {
      setLoadingC(false);
    }
  };

  const handleMemberChange = (idx: number, key: 'nama' | 'jemaat', value: string) => {
    onChange((prev) => {
      const next = [...prev.anggotaTim];
      next[idx] = { ...next[idx], [key]: value };
      return { ...prev, anggotaTim: next };
    });
  };

  const handleAddMember = () => {
    if (form.anggotaTim.length >= MAX_ANGGOTA_TIM) return;
    onChange((prev) => ({
      ...prev,
      anggotaTim: [...prev.anggotaTim, { nama: '', jemaat: '' }],
    }));
  };

  const handleRemoveMember = (idx: number) => {
    if (form.anggotaTim.length <= 1) return;
    onChange((prev) => ({
      ...prev,
      anggotaTim: prev.anggotaTim.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-1.5 border-b border-line pb-4 sm:space-y-2 sm:pb-5">
        <p className="eyebrow">Bagian 0 dari 5</p>
        <h2 className="text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
          Identitas Kelompok & Data Materi
        </h2>
        <p className="text-[13px] leading-relaxed text-muted sm:text-sm">
          Isi daftar anggota tim kerja lokakarya dan informasi dasar materi bina sebelum menyusun
          kompetensi.
        </p>
      </div>

      {/* Anggota Tim Kerja */}
      <section aria-labelledby="anggota-tim-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h3 id="anggota-tim-heading" className="flex items-center gap-2 text-base font-semibold text-ink">
              <span className="section-num">01</span>
              Anggota Tim Kerja
            </h3>
            <p className="text-xs text-faint">
              Minimal 1 anggota, maksimal {MAX_ANGGOTA_TIM} orang (Nama & Asal Jemaat / Mupel /
              Lembaga).
            </p>
          </div>
          <span className="font-mono text-xs text-faint tabular-nums">
            {form.anggotaTim.length}/{MAX_ANGGOTA_TIM}
          </span>
        </div>

        <div className="space-y-3">
          {form.anggotaTim.map((member, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-line/80 bg-surface-muted/50 p-4 sm:grid-cols-12 sm:items-end sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0"
            >
              <div className="flex items-center justify-between sm:hidden">
                <span className="text-[11px] font-semibold tracking-wider text-faint uppercase">
                  Anggota {idx + 1}
                </span>
                <button
                  type="button"
                  disabled={form.anggotaTim.length <= 1}
                  aria-label={`Hapus anggota ${idx + 1}`}
                  onClick={() => handleRemoveMember(idx)}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-faint transition-colors hover:bg-danger-soft hover:text-danger-strong active:bg-danger-soft disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor={`anggota-nama-${idx}`}
                  className="block text-xs font-medium text-body"
                >
                  <span className="sm:hidden">Nama Lengkap</span>
                  <span className="hidden sm:inline">Anggota {idx + 1} — Nama Lengkap</span>
                </label>
                <input
                  id={`anggota-nama-${idx}`}
                  type="text"
                  value={member.nama}
                  onChange={(e) => handleMemberChange(idx, 'nama', e.target.value)}
                  placeholder="Contoh: Pdt. Nitis Harsono"
                  className="field mt-1"
                />
              </div>

              <div className="sm:col-span-6">
                <label
                  htmlFor={`anggota-jemaat-${idx}`}
                  className="block text-xs font-medium text-body"
                >
                  Jemaat / Mupel / Lembaga
                </label>
                <input
                  id={`anggota-jemaat-${idx}`}
                  type="text"
                  value={member.jemaat}
                  onChange={(e) => handleMemberChange(idx, 'jemaat', e.target.value)}
                  placeholder="Contoh: GPIB Paulus Jakarta / MS XXII"
                  className="field mt-1"
                />
              </div>

              <div className="hidden justify-end sm:col-span-1 sm:flex">
                <button
                  type="button"
                  disabled={form.anggotaTim.length <= 1}
                  aria-label={`Hapus anggota ${idx + 1}`}
                  onClick={() => handleRemoveMember(idx)}
                  className="flex items-center justify-center rounded-md p-2 text-faint transition-colors hover:border-danger-line hover:bg-danger-soft hover:text-danger-strong disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          disabled={form.anggotaTim.length >= MAX_ANGGOTA_TIM}
          onClick={handleAddMember}
          className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-line-strong px-3.5 py-2 text-xs font-medium text-body transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Tambah Anggota Tim
        </button>
      </section>

      <hr className="border-line" />

      {/* Data Materi */}
      <section aria-labelledby="data-materi-heading" className="space-y-6">
        <h3 id="data-materi-heading" className="flex items-center gap-2 text-base font-semibold text-ink">
          <span className="section-num">02</span>
          Data Modul & Materi Bina
        </h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
          <div className="sm:col-span-4">
            <label htmlFor="kode-modul" className="block text-xs font-medium text-body">
              Kode Modul <span className="text-danger">*</span>
            </label>
            <input
              id="kode-modul"
              type="text"
              maxLength={20}
              value={form.kode}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, kode: e.target.value.toUpperCase() }))
              }
              placeholder="Contoh: F4"
              className="field mt-1 font-mono font-medium uppercase placeholder:font-sans placeholder:normal-case"
            />
          </div>

          <div className="sm:col-span-8">
            <label htmlFor="nama-materi" className="block text-xs font-medium text-body">
              Nama Materi <span className="text-danger">*</span>
            </label>
            <input
              id="nama-materi"
              type="text"
              maxLength={255}
              value={form.namaMateri}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, namaMateri: e.target.value }))
              }
              placeholder="Contoh: Pemendetaan"
              className="field mt-1"
            />
          </div>
        </div>

        {/* Jalur */}
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-medium text-body">
            Jalur Materi <span className="text-danger">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {JALUR_OPTIONS.map((opt) => {
              const checked = form.jalur === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors sm:rounded-md ${
                    checked
                      ? 'border-brand bg-brand/5'
                      : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <input
                    type="radio"
                    name="jalur-materi"
                    value={opt.value}
                    checked={checked}
                    onChange={() =>
                      onChange((prev) => ({
                        ...prev,
                        jalur: opt.value,
                        jenjangSasaran: (prev.jenjangSasaran ?? []).filter((item) =>
                          JENJANG_SASARAN_BY_JALUR[opt.value].includes(item)
                        ),
                      }))
                    }
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-ink">
                      {opt.value}
                    </span>
                    <span className="mt-0.5 block text-xs text-faint">{opt.desc}</span>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Auto-display Pertanyaan Pokok Jalur (Read-only) */}
        <div
          role="status"
          aria-live="polite"
          className="flex items-start gap-2.5 rounded-md border border-line bg-surface-muted px-4 py-3 text-xs text-body"
        >
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <span className="font-semibold">Pertanyaan Pokok Jalur {form.jalur}:</span>{' '}
            <span>{pertanyaanPokok}</span>
          </div>
        </div>

        {/* Status Materi */}
        <fieldset className="space-y-2.5">
          <legend className="text-xs font-medium text-body">
            Status Materi <span className="text-danger">*</span>
          </legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STATUS_OPTIONS.map((opt) => {
              const checked = form.status === opt.value;
              return (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3.5 transition-colors sm:rounded-md ${
                    checked
                      ? opt.value === 'Dihapus'
                        ? 'border-danger bg-danger-soft/50'
                        : 'border-brand bg-brand/5'
                      : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <input
                    type="radio"
                    name="status-materi"
                    value={opt.value}
                    checked={checked}
                    onChange={() => onChange((prev) => ({ ...prev, status: opt.value }))}
                    className="mt-0.5 h-4 w-4 accent-brand"
                  />
                  <div>
                    <span className="block text-sm font-semibold text-ink">
                      {opt.value}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-faint">
                      {opt.desc}
                    </span>
                  </div>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* Conditional Alasan Hapus */}
        {form.status === 'Dihapus' && (
          <div className="space-y-4 rounded-lg border border-danger-line bg-danger-soft/60 p-5">
            <div className="flex items-start gap-2.5 text-danger-ink">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-strong" aria-hidden="true" />
              <div className="text-xs leading-relaxed">
                <p className="font-semibold">Status Materi: Dihapus</p>
                <p className="mt-0.5 text-danger-deep">
                  Sesuai ketentuan Lokakarya, jika materi diusulkan untuk dihapus maka pengisian
                  form berhenti di Bagian 0. Wajib tuliskan alasan teologis/operasionalnya.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="alasan-hapus"
                className="block text-xs font-medium text-danger-ink"
              >
                Alasan Penghapusan Materi <span className="text-danger">*</span>
              </label>
              <textarea
                id="alasan-hapus"
                rows={3}
                value={form.alasanHapus}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, alasanHapus: e.target.value }))
                }
                placeholder="Jelaskan alasan penghapusan atau penggabungan materi ini..."
                className="field mt-1 border-danger-line-strong focus:border-danger focus:ring-danger/15"
              />
            </div>

            {onArchiveDeleted && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onArchiveDeleted}
                  className="rounded-md bg-danger-strong px-4 py-2 text-sm font-medium text-white hover:bg-danger-deep"
                >
                  Simpan & Finalisasi Usulan Penghapusan
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tanggal Pengisian + Deskripsi & Tujuan Materi (langsung tampil, opsional) */}
        <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-4">
            <label htmlFor="tanggal-pengisian" className="block text-xs font-medium text-body">
              Tanggal Pengisian <span className="font-normal text-subtle">· opsional</span>
            </label>
            <input
              id="tanggal-pengisian"
              type="date"
              value={form.tanggalPengisian ?? ''}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, tanggalPengisian: e.target.value }))
              }
              className="field mt-1"
            />
          </div>
          <p className="text-xs text-faint sm:col-span-8">
            Tanggal penyusunan atau pembaruan draft materi ini.
          </p>
        </div>

        {form.status !== 'Dihapus' && (
          <div className="space-y-4 border-t border-line pt-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <span className="section-num">03</span>
                    Deskripsi & Tujuan Materi
                  </h4>
                  <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-micro font-medium text-faint">
                    opsional · memperkaya saran AI
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-faint">
                  Mengisi deskripsi dan tujuan membantu AI memberi rekomendasi lebih presisi pada
                  Langkah 1–3.
                </p>
              </div>
              <button
                type="button"
                disabled={!hasNamaMateri || loadingC}
                title={
                  !hasNamaMateri
                    ? 'Isi Nama Materi dulu di atas'
                    : 'Generate 4 rumusan Deskripsi & Tujuan dengan Gemini AI'
                }
                onClick={() => void handleSuggestKelompokC(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-body transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                ✨ Saran AI
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="deskripsi-singkat" className="block text-xs font-medium text-body">
                  Deskripsi Singkat <span className="font-normal text-subtle">· opsional</span>
                </label>
                <textarea
                  id="deskripsi-singkat"
                  rows={3}
                  maxLength={500}
                  value={form.deskripsiSingkat ?? ''}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, deskripsiSingkat: e.target.value }))
                  }
                  placeholder="Apa isi materi ini? 2-3 kalimat."
                  className="field mt-1"
                />
                <p className="mt-1 text-xs text-faint">
                  Ikhtisar materi; memperkaya rekomendasi AI. (maks. 500 karakter)
                </p>
              </div>

              <div>
                <label htmlFor="tujuan-umum" className="block text-xs font-medium text-body">
                  Tujuan Umum <span className="font-normal text-subtle">· opsional</span>
                </label>
                <textarea
                  id="tujuan-umum"
                  rows={3}
                  maxLength={500}
                  value={form.tujuanUmum ?? ''}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, tujuanUmum: e.target.value }))
                  }
                  placeholder="Apa yang ingin dicapai peserta setelah mengikuti materi ini?"
                  className="field mt-1"
                />
                <p className="mt-1 text-xs text-faint">
                  Arah capaian utama pembinaan; memperkaya rekomendasi AI. (maks. 500 karakter)
                </p>
              </div>

              <div>
                <label htmlFor="konteks-kebutuhan" className="block text-xs font-medium text-body">
                  Konteks Kebutuhan <span className="font-normal text-subtle">· opsional</span>
                </label>
                <textarea
                  id="konteks-kebutuhan"
                  rows={2}
                  maxLength={500}
                  value={form.konteksKebutuhan ?? ''}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, konteksKebutuhan: e.target.value }))
                  }
                  placeholder="Mengapa materi ini diperlukan sekarang? (opsional)"
                  className="field mt-1"
                />
                <p className="mt-1 text-xs text-faint">Latar belakang urgensi materi saat ini.</p>
              </div>

              <div>
                <label htmlFor="hasil-diharapkan" className="block text-xs font-medium text-body">
                  Hasil Diharapkan <span className="font-normal text-subtle">· opsional</span>
                </label>
                <textarea
                  id="hasil-diharapkan"
                  rows={2}
                  maxLength={500}
                  value={form.hasilDiharapkan ?? ''}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, hasilDiharapkan: e.target.value }))
                  }
                  placeholder="Perubahan nyata apa yang diharapkan pada peserta? (opsional)"
                  className="field mt-1"
                />
                <p className="mt-1 text-xs text-faint">Dampak konkret pasca-pembinaan.</p>
              </div>
            </div>

            {(loadingC || previewC || errorC) && (
              <AiSuggestionCard
                title="Saran AI untuk Deskripsi & Tujuan"
                sourceLabel="Gemini AI"
                fields={previewC ?? []}
                loading={loadingC}
                error={errorC}
                onRetry={() => void handleSuggestKelompokC(true)}
                onApplyField={(key, value) => {
                  if (typeof value !== 'string') return;
                  onChange((prev) => ({ ...prev, [key]: value }));
                }}
                onApplyAll={() => {
                  if (!previewC) return;
                  onChange((prev) => {
                    const next = { ...prev };
                    for (const item of previewC) {
                      if (typeof item.value === 'string') {
                        (next as Record<string, unknown>)[item.key] = item.value;
                      }
                    }
                    return next;
                  });
                  setPreviewC(null);
                }}
                onDismiss={() => {
                  setPreviewC(null);
                  setErrorC(null);
                }}
              />
            )}
          </div>
        )}
      </section>

      {/* Konteks Materi Tambahan (Opsional, Default Collapsed) */}
      <section aria-labelledby="konteks-opsional-heading" className="border-t border-line pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 id="konteks-opsional-heading" className="text-base font-semibold text-ink">
                Konteks Materi Tambahan
              </h3>
              <span className="rounded-full bg-surface-sunken px-2.5 py-0.5 text-micro font-medium text-muted">
                Opsional – isi bila tersedia
              </span>
            </div>
            <p className="mt-0.5 text-xs text-faint">
              Bagian ini tidak wajib diisi dan tidak menghalangi langkah selanjutnya.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="font-mono text-xs text-faint tabular-nums">
              {filledOptionalCount}/12 field tambahan terisi
            </span>
            <button
              type="button"
              onClick={() => setShowOptionalContext((prev) => !prev)}
              aria-expanded={showOptionalContext}
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-body transition-colors hover:border-brand hover:text-brand"
            >
              {showOptionalContext ? (
                <>
                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  Sembunyikan konteks materi
                </>
              ) : (
                <>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  + Tampilkan konteks materi (opsional)
                </>
              )}
            </button>
          </div>
        </div>

        {showOptionalContext && (
          <div className="mt-4 space-y-3">
            {/* Kelompok B - Konteks Sasaran */}
            <details open className="group rounded-lg border border-line bg-surface-muted/40 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink">
                <span>1. Konteks Sasaran</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!hasNamaMateri}
                    title={!hasNamaMateri ? 'Isi Nama Materi dulu di atas' : 'Saran lookup Kelompok B'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSuggestLookupGroup('B');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-2 py-0.5 text-micro font-medium text-body transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Saran AI
                  </button>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-faint border border-line">
                    opsional
                  </span>
                </div>
              </summary>
              <div className="mt-4 space-y-4 border-t border-line pt-4">
                <div>
                  <span className="block text-xs font-medium text-body">
                    Jenjang Sasaran ({form.jalur}){' '}
                    <span className="font-normal text-subtle">· opsional</span>
                  </span>
                  <p className="mt-0.5 text-xs text-faint">
                    Untuk siapa materi ini? Pilih jenjang sesuai jalur.
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {jenjangOptions.map((opt) => {
                      const checked = (form.jenjangSasaran ?? []).includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
                            checked
                              ? 'border-brand bg-brand/5 text-ink font-medium'
                              : 'border-line bg-surface text-body hover:border-line-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onChange((prev) => ({
                                ...prev,
                                jenjangSasaran: toggleArrayItem(prev.jenjangSasaran, opt),
                              }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                  <div className="sm:col-span-8">
                    <label htmlFor="profil-peserta" className="block text-xs font-medium text-body">
                      Profil Peserta <span className="font-normal text-subtle">· opsional</span>
                    </label>
                    <textarea
                      id="profil-peserta"
                      rows={2}
                      maxLength={300}
                      value={form.profilPeserta ?? ''}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, profilPeserta: e.target.value }))
                      }
                      placeholder="Contoh: Mahasiswa teologi tingkat akhir, usia 22-28 tahun..."
                      className="field mt-1"
                    />
                    <p className="mt-1 text-xs text-faint">
                      Deskripsikan siapa persisnya peserta yang dibina. (maks. 300 karakter)
                    </p>
                  </div>

                  <div className="sm:col-span-4">
                    <label htmlFor="estimasi-peserta" className="block text-xs font-medium text-body">
                      Estimasi Peserta <span className="font-normal text-subtle">· opsional</span>
                    </label>
                    <input
                      id="estimasi-peserta"
                      type="number"
                      min={1}
                      max={500}
                      value={form.estimasiPeserta ?? ''}
                      onChange={(e) => {
                        const raw = e.target.value;
                        const num = raw === '' ? null : Number(raw);
                        onChange((prev) => ({
                          ...prev,
                          estimasiPeserta:
                            num !== null && Number.isFinite(num) ? Math.min(500, Math.max(1, num)) : null,
                        }));
                      }}
                      placeholder="25"
                      className="field mt-1"
                    />
                    <p className="mt-1 text-xs text-faint">Perkiraan jumlah peserta per sesi (1–500).</p>
                  </div>
                </div>
                {(previewB || previewBError) && (
                  <AiSuggestionCard
                    title="Saran Referensi untuk Kelompok B"
                    sourceLabel="Lookup Modul"
                    fields={previewB ?? []}
                    error={previewBError}
                    onApplyAll={() => {
                      if (!previewB) return;
                      const entry = previewB.find((f) => f.key === 'jenjangSasaran');
                      if (entry && Array.isArray(entry.value)) {
                        const allowed = JENJANG_SASARAN_BY_JALUR[form.jalur] ?? [];
                        const matched = entry.value.filter((j) => allowed.includes(j));
                        onChange((prev) => ({
                          ...prev,
                          jenjangSasaran: matched.length > 0 ? matched : (entry.value as string[]),
                        }));
                      }
                      setPreviewB(null);
                    }}
                    onDismiss={() => {
                      setPreviewB(null);
                      setPreviewBError(null);
                    }}
                  />
                )}
              </div>
            </details>

            {/* 2. Rujukan & Mandat */}
            <details open={Boolean(previewD) || Boolean(previewDError)} className="group rounded-lg border border-line bg-surface-muted/40 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink">
                <span>2. Rujukan & Mandat</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!hasNamaMateri}
                    title={!hasNamaMateri ? 'Isi Nama Materi dulu di atas' : 'Saran lookup Kelompok D'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSuggestLookupGroup('D');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-2 py-0.5 text-micro font-medium text-body transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Saran AI
                  </button>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-faint border border-line">
                    opsional
                  </span>
                </div>
              </summary>
              <div className="mt-4 space-y-4 border-t border-line pt-4">
                <div>
                  <span className="block text-xs font-medium text-body">
                    Sumber Rujukan <span className="font-normal text-subtle">· opsional</span>
                  </span>
                  <p className="mt-0.5 text-xs text-faint">
                    Pilih dokumen/kurikulum rujukan yang mendasari materi ini.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {SUMBER_RUJUKAN_OPTIONS.map((opt) => {
                      const checked = (form.sumberRujukan ?? []).includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                            checked
                              ? 'border-brand bg-brand/5 font-semibold text-ink'
                              : 'border-line bg-surface text-body hover:border-line-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onChange((prev) => ({
                                ...prev,
                                sumberRujukan: toggleArrayItem(prev.sumberRujukan, opt),
                              }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="kode-katalog-2021" className="block text-xs font-medium text-body">
                      Kode Katalog 2021 <span className="font-normal text-subtle">· opsional</span>
                    </label>
                    <input
                      id="kode-katalog-2021"
                      type="text"
                      maxLength={50}
                      value={form.kodeKatalog2021 ?? ''}
                      onChange={(e) =>
                        onChange((prev) => ({ ...prev, kodeKatalog2021: e.target.value }))
                      }
                      placeholder="Contoh: K21-F4"
                      className="field mt-1"
                    />
                    <p className="mt-1 text-xs text-faint">Kode pada Katalog 2021 bila ada.</p>
                  </div>

                  <div>
                    <label htmlFor="mandat" className="block text-xs font-medium text-body">
                      Mandat <span className="font-normal text-subtle">· opsional</span>
                    </label>
                    <input
                      id="mandat"
                      type="text"
                      maxLength={255}
                      value={form.mandat ?? ''}
                      onChange={(e) => onChange((prev) => ({ ...prev, mandat: e.target.value }))}
                      placeholder="Contoh: Arahan MS 28 Okt 2026"
                      className="field mt-1"
                    />
                    <p className="mt-1 text-xs text-faint">Dasar penugasan atau keputusan sidang.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <fieldset>
                    <legend className="text-xs font-medium text-body">
                      Gelombang <span className="font-normal text-subtle">· opsional</span>
                    </legend>
                    <div className="mt-2 space-y-1.5">
                      {GELOMBANG_OPTIONS.map((opt) => (
                        <label
                          key={opt.value}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs text-body hover:border-line-strong"
                        >
                          <input
                            type="radio"
                            name="gelombang-materi"
                            value={opt.value}
                            checked={form.gelombang === opt.value}
                            onChange={() =>
                              onChange((prev) => ({ ...prev, gelombang: opt.value }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset>
                    <legend className="text-xs font-medium text-body">
                      Output Gelombang <span className="font-normal text-subtle">· opsional</span>
                    </legend>
                    <div className="mt-2 space-y-1.5">
                      {OUTPUT_GELOMBANG_OPTIONS.map((opt) => (
                        <label
                          key={opt}
                          className="flex cursor-pointer items-center gap-2 rounded-md border border-line bg-surface px-3 py-2 text-xs text-body hover:border-line-strong"
                        >
                          <input
                            type="radio"
                            name="output-gelombang"
                            value={opt}
                            checked={form.outputGelombang === opt}
                            onChange={() =>
                              onChange((prev) => ({ ...prev, outputGelombang: opt }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </div>
                {(previewD || previewDError) && (
                  <AiSuggestionCard
                    title="Saran Referensi untuk Kelompok D"
                    sourceLabel="Lookup Modul"
                    fields={previewD ?? []}
                    error={previewDError}
                    onApplyField={(key, value) => {
                      onChange((prev) => ({ ...prev, [key]: value }));
                    }}
                    onApplyAll={() => {
                      if (!previewD) return;
                      onChange((prev) => {
                        const next = { ...prev };
                        for (const item of previewD) {
                          (next as Record<string, unknown>)[item.key] = item.value;
                        }
                        return next;
                      });
                      setPreviewD(null);
                    }}
                    onDismiss={() => {
                      setPreviewD(null);
                      setPreviewDError(null);
                    }}
                  />
                )}
              </div>
            </details>

            {/* Kelompok E - Siklus Bina: Empat Rumah */}
            <details open={Boolean(previewE) || Boolean(previewEError)} className="group rounded-lg border border-line bg-surface-muted/40 p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-ink">
                <span>3. Siklus Bina: Empat Rumah & Lima Area</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={!hasNamaMateri}
                    title={!hasNamaMateri ? 'Isi Nama Materi dulu di atas' : 'Saran lookup Kelompok E'}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleSuggestLookupGroup('E');
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface px-2 py-0.5 text-micro font-medium text-body transition-colors hover:border-brand hover:text-brand disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Saran AI
                  </button>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-faint border border-line">
                    opsional
                  </span>
                </div>
              </summary>
              <div className="mt-4 space-y-4 border-t border-line pt-4">
                <div>
                  <span className="block text-xs font-medium text-body">
                    Rumah Terlibat <span className="font-normal text-subtle">· opsional</span>
                  </span>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {RUMAH_TERLIBAT_OPTIONS.map((opt) => {
                      const checked = (form.rumahTerlibat ?? []).includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors ${
                            checked
                              ? 'border-brand bg-brand/5 font-medium text-ink'
                              : 'border-line bg-surface text-body hover:border-line-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onChange((prev) => ({
                                ...prev,
                                rumahTerlibat: toggleArrayItem(prev.rumahTerlibat, opt),
                              }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <span className="block text-xs font-medium text-body">
                      Bentuk Kegiatan <span className="font-normal text-subtle">· opsional</span>
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {BENTUK_KEGIATAN_OPTIONS.map((opt) => {
                        const checked = (form.bentukKegiatan ?? []).includes(opt);
                        return (
                          <label
                            key={opt}
                            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                              checked
                                ? 'border-brand bg-brand/5 font-medium text-ink'
                                : 'border-line bg-surface text-body hover:border-line-strong'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                onChange((prev) => ({
                                  ...prev,
                                  bentukKegiatan: toggleArrayItem(prev.bentukKegiatan, opt),
                                }))
                              }
                              className="h-3.5 w-3.5 accent-brand"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="durasi-bina" className="block text-xs font-medium text-body">
                      Durasi <span className="font-normal text-subtle">· opsional</span>
                    </label>
                    <input
                      id="durasi-bina"
                      type="text"
                      maxLength={100}
                      value={form.durasi ?? ''}
                      onChange={(e) => onChange((prev) => ({ ...prev, durasi: e.target.value }))}
                      placeholder="Contoh: 4 sesi @ 90 menit + 1 proyek refleksi"
                      className="field mt-1"
                    />
                    <p className="mt-1 text-xs text-faint">Perkiraan durasi dan pola sesi.</p>
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-medium text-body">
                    Lima Area Pelayanan <span className="font-normal text-subtle">· opsional</span>
                  </span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {LIMA_AREA_OPTIONS.map((opt) => {
                      const checked = (form.limaArea ?? []).includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors ${
                            checked
                              ? 'border-brand bg-brand/5 font-medium text-ink'
                              : 'border-line bg-surface text-body hover:border-line-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              onChange((prev) => ({
                                ...prev,
                                limaArea: toggleArrayItem(prev.limaArea, opt),
                              }))
                            }
                            className="h-3.5 w-3.5 accent-brand"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
                {(previewE || previewEError) && (
                  <AiSuggestionCard
                    title="Saran Referensi untuk Kelompok E"
                    sourceLabel="Lookup Modul"
                    fields={previewE ?? []}
                    error={previewEError}
                    onApplyField={(key, value) => {
                      onChange((prev) => ({ ...prev, [key]: value }));
                    }}
                    onApplyAll={() => {
                      if (!previewE) return;
                      onChange((prev) => {
                        const next = { ...prev };
                        for (const item of previewE) {
                          (next as Record<string, unknown>)[item.key] = item.value;
                        }
                        return next;
                      });
                      setPreviewE(null);
                    }}
                    onDismiss={() => {
                      setPreviewE(null);
                      setPreviewEError(null);
                    }}
                  />
                )}
              </div>
            </details>
          </div>
        )}
      </section>
    </div>
  );
};
