import React, { useState } from 'react';
import { AlertTriangle, Check, Loader2, RefreshCw, Sparkles, X } from 'lucide-react';
import type { GelombangMateri, OutputGelombang } from '../types/form.ts';

export interface Bagian0SuggestResponse {
  modulMatched: { kode: string; namaModul: string } | null;
  kelompokB: {
    jenjangSasaran: string[];
    profilPeserta: string | null;
    estimasiPeserta: number | null;
    sumber: 'lookup';
  } | null;
  kelompokC: {
    deskripsiSingkat: string;
    tujuanUmum: string;
    konteksKebutuhan: string;
    hasilDiharapkan: string;
    cached?: boolean;
  } | null;
  kelompokCError: string | null;
  kelompokD: {
    sumberRujukan: string[];
    mandat: string;
    gelombang: GelombangMateri;
    outputGelombang: OutputGelombang;
    kodeKatalog2021: string | null;
    sumber: 'lookup';
  } | null;
  kelompokE: {
    rumahTerlibat: string[];
    bentukKegiatan: string[];
    limaArea: string[];
    durasi: string;
    sumber: 'lookup';
  } | null;
  partialSuccess: boolean;
}

type ModalTab = 'B' | 'C' | 'D' | 'E';

interface Bagian0AiModalProps {
  open: boolean;
  loading: boolean;
  data: Bagian0SuggestResponse | null;
  cachedHit: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onRetryC: () => void;
  onApplyGroup: (group: ModalTab) => void;
  onApplyAllAvailable: () => void;
}

export const Bagian0AiModal: React.FC<Bagian0AiModalProps> = ({
  open,
  loading,
  data,
  cachedHit,
  onClose,
  onRefresh,
  onRetryC,
  onApplyGroup,
  onApplyAllAvailable,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('C');
  const [appliedTabs, setAppliedTabs] = useState<Record<ModalTab, boolean>>({
    B: false,
    C: false,
    D: false,
    E: false,
  });

  if (!open) return null;

  const handleApplyTab = (tab: ModalTab) => {
    onApplyGroup(tab);
    setAppliedTabs((prev) => ({ ...prev, [tab]: true }));
  };

  const tabs: Array<{ id: ModalTab; label: string; ready: boolean; hasError?: boolean }> = [
    { id: 'B', label: 'Kelompok B', ready: Boolean(data?.kelompokB) },
    {
      id: 'C',
      label: 'Kelompok C (AI)',
      ready: Boolean(data?.kelompokC),
      hasError: Boolean(data?.kelompokCError),
    },
    { id: 'D', label: 'Kelompok D', ready: Boolean(data?.kelompokD) },
    { id: 'E', label: 'Kelompok E', ready: Boolean(data?.kelompokE) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bagian0-ai-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h2
                id="bagian0-ai-modal-title"
                className="font-display text-lg font-semibold text-slate-900"
              >
                Review Saran Konteks Bagian 0
              </h2>
              {cachedHit && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  Cache 24j
                </span>
              )}
            </div>
            {data?.modulMatched ? (
              <p className="mt-0.5 text-xs text-slate-500">
                Referensi modul terdeteksi:{' '}
                <strong className="text-slate-700">
                  {data.modulMatched.kode} — {data.modulMatched.namaModul}
                </strong>
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500">
                Kelompok C dihasilkan oleh Gemini AI; Kelompok B, D, E dari referensi modul.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              Refresh saran
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal saran"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-200 bg-slate-50 px-5 pt-2">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-t-lg border-x border-t px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-slate-200 bg-white text-[#1E3A8A]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                {appliedTabs[tab.id] && (
                  <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                )}
                {tab.hasError && (
                  <AlertTriangle className="h-3 w-3 text-amber-600" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {loading && !data ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#1E3A8A]" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-slate-700">
                Menyiapkan lookup modul & saran Gemini AI...
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'B' && (
                <div className="space-y-3">
                  {data?.kelompokB ? (
                    <>
                      <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                        <p className="text-xs font-semibold text-slate-700">
                          Jenjang Sasaran (Lookup Modul)
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {data.kelompokB.jenjangSasaran.map((j) => (
                            <span
                              key={j}
                              className="rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs text-blue-900"
                            >
                              {j}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('B')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.B ? 'Diterapkan ke Kelompok B' : 'Terapkan Kelompok B'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Tidak ada data lookup modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'C' && (
                <div className="space-y-3">
                  {loading && (
                    <div className="space-y-2.5" aria-busy="true">
                      <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
                      <div className="h-16 animate-pulse rounded-lg bg-slate-100" />
                    </div>
                  )}
                  {!loading && data?.kelompokCError && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold">Saran Gemini untuk Kelompok C gagal dimuat</p>
                          <p className="mt-0.5">{data.kelompokCError}</p>
                          <p className="mt-1 text-amber-800">
                            Kelompok B, D, dan E dari lookup tetap tersedia di tab lain.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onRetryC}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Coba Lagi
                      </button>
                    </div>
                  )}
                  {!loading && data?.kelompokC && (
                    <>
                      {[
                        { label: 'Deskripsi Singkat', value: data.kelompokC.deskripsiSingkat },
                        { label: 'Tujuan Umum', value: data.kelompokC.tujuanUmum },
                        { label: 'Konteks Kebutuhan', value: data.kelompokC.konteksKebutuhan },
                        { label: 'Hasil Diharapkan', value: data.kelompokC.hasilDiharapkan },
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                        >
                          <p className="text-xs font-semibold text-slate-700">{item.label}</p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-800">
                            {item.value}
                          </p>
                        </div>
                      ))}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('C')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.C ? 'Diterapkan ke Kelompok C' : 'Terapkan Kelompok C'}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}

              {activeTab === 'D' && (
                <div className="space-y-3">
                  {data?.kelompokD ? (
                    <>
                      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                        <p>
                          <strong className="text-slate-700">Sumber Rujukan:</strong>{' '}
                          {data.kelompokD.sumberRujukan.join(', ')}
                        </p>
                        <p>
                          <strong className="text-slate-700">Mandat:</strong>{' '}
                          {data.kelompokD.mandat}
                        </p>
                        <p>
                          <strong className="text-slate-700">Gelombang:</strong>{' '}
                          {data.kelompokD.gelombang} ·{' '}
                          <strong className="text-slate-700">Output:</strong>{' '}
                          {data.kelompokD.outputGelombang}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('D')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.D ? 'Diterapkan ke Kelompok D' : 'Terapkan Kelompok D'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Tidak ada data rujukan modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'E' && (
                <div className="space-y-3">
                  {data?.kelompokE ? (
                    <>
                      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                        <p>
                          <strong className="text-slate-700">Rumah Terlibat:</strong>{' '}
                          {data.kelompokE.rumahTerlibat.join(', ')}
                        </p>
                        <p>
                          <strong className="text-slate-700">Bentuk Kegiatan:</strong>{' '}
                          {data.kelompokE.bentukKegiatan.join(', ')}
                        </p>
                        <p>
                          <strong className="text-slate-700">Lima Area:</strong>{' '}
                          {data.kelompokE.limaArea.join(', ')}
                        </p>
                        <p>
                          <strong className="text-slate-700">Estimasi Durasi:</strong>{' '}
                          {data.kelompokE.durasi}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('E')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-900"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.E ? 'Diterapkan ke Kelompok E' : 'Terapkan Kelompok E'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Tidak ada data siklus bina modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <p className="text-xs text-slate-500">
            Data baru akan tersimpan ke Supabase setelah Anda klik Terapkan.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Tutup
            </button>
            <button
              type="button"
              disabled={loading || !data}
              onClick={() => {
                onApplyAllAvailable();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-4 py-2 text-xs font-medium text-white hover:bg-blue-900 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Terapkan Semua Tersedia
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
