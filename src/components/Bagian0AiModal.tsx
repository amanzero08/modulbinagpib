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
    {
      id: 'C',
      label: 'Deskripsi & Tujuan (AI)',
      ready: Boolean(data?.kelompokC),
      hasError: Boolean(data?.kelompokCError),
    },
    { id: 'B', label: 'Konteks Sasaran', ready: Boolean(data?.kelompokB) },
    { id: 'D', label: 'Rujukan & Mandat', ready: Boolean(data?.kelompokD) },
    { id: 'E', label: 'Siklus Bina', ready: Boolean(data?.kelompokE) },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bagian0-ai-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-overlay p-0 sm:items-center sm:p-4"
    >
      <div className="flex modal-box w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-xl sm:rounded-lg">
        <div
          className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line-strong sm:hidden"
          aria-hidden="true"
        />
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5 sm:py-4">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-subtle" aria-hidden="true" />
              <h2
                id="bagian0-ai-modal-title"
                className="text-base font-semibold text-ink sm:text-lg"
              >
                Review Saran Konteks Bagian 0
              </h2>
              {cachedHit && (
                <span className="rounded-full bg-surface-sunken px-2 py-0.5 text-micro font-medium text-muted">
                  Cache 24j
                </span>
              )}
            </div>
            {data?.modulMatched ? (
              <p className="mt-0.5 text-xs text-faint">
                Referensi modul terdeteksi:{' '}
                <strong className="text-body">
                  {data.modulMatched.kode} — {data.modulMatched.namaModul}
                </strong>
              </p>
            ) : (
              <p className="mt-0.5 text-xs text-faint">
                Kelompok C dihasilkan oleh Gemini AI; Kelompok B, D, E dari referensi modul.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={onRefresh}
              className="btn-secondary px-2.5 py-1.5 text-xs"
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
              className="rounded-md p-1.5 text-faint hover:bg-surface-sunken hover:text-ink-soft"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="scrollbar-none flex gap-1 overflow-x-auto border-b border-line bg-surface-muted px-4 pt-2 sm:px-5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-t-lg border-x border-t px-3.5 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-line bg-surface text-brand'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                <span>{tab.label}</span>
                {appliedTabs[tab.id] && (
                  <Check className="h-3 w-3 text-success" aria-hidden="true" />
                )}
                {tab.hasError && (
                  <AlertTriangle className="h-3 w-3 text-warning" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {loading && !data ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-brand" aria-hidden="true" />
              <p className="mt-3 text-sm font-medium text-body">
                Menyiapkan lookup modul & saran Gemini AI...
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'B' && (
                <div className="space-y-3">
                  {data?.kelompokB ? (
                    <>
                      <div className="rounded-md border border-line bg-surface-muted p-3.5">
                        <p className="text-xs font-semibold text-body">
                          Jenjang Sasaran (Lookup Modul)
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {data.kelompokB.jenjangSasaran.map((j) => (
                            <span
                              key={j}
                              className="rounded-md border border-line bg-surface-muted px-2 py-0.5 text-xs text-brand"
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
                          className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-deep"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.B ? 'Diterapkan ke Konteks Sasaran' : 'Terapkan Konteks Sasaran'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-faint">
                      Tidak ada data lookup modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'C' && (
                <div className="space-y-3">
                  {loading && (
                    <div className="space-y-2.5" aria-busy="true">
                      <div className="h-16 animate-pulse rounded-md bg-surface-sunken" />
                      <div className="h-16 animate-pulse rounded-md bg-surface-sunken" />
                    </div>
                  )}
                  {!loading && data?.kelompokCError && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning-line bg-warning-soft p-4 text-xs text-warning-ink">
                      <div className="flex items-start gap-2">
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-warning-strong"
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-semibold">Saran Gemini untuk Kelompok C gagal dimuat</p>
                          <p className="mt-0.5">{data.kelompokCError}</p>
                          <p className="mt-1 text-warning-deep">
                            Kelompok B, D, dan E dari lookup tetap tersedia di tab lain.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onRetryC}
                        className="inline-flex items-center gap-1.5 rounded-md border border-warning-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-warning-ink hover:bg-warning-soft"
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
                          className="rounded-md border border-line bg-surface-muted p-3.5"
                        >
                          <p className="text-xs font-semibold text-body">{item.label}</p>
                          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                            {item.value}
                          </p>
                        </div>
                      ))}
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('C')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-deep"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.C ? 'Diterapkan ke Deskripsi & Tujuan' : 'Terapkan Deskripsi & Tujuan'}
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
                      <div className="space-y-2 rounded-md border border-line bg-surface-muted p-3.5 text-xs">
                        <p>
                          <strong className="text-body">Sumber Rujukan:</strong>{' '}
                          {data.kelompokD.sumberRujukan.join(', ')}
                        </p>
                        <p>
                          <strong className="text-body">Mandat:</strong>{' '}
                          {data.kelompokD.mandat}
                        </p>
                        <p>
                          <strong className="text-body">Gelombang:</strong>{' '}
                          {data.kelompokD.gelombang} ·{' '}
                          <strong className="text-body">Output:</strong>{' '}
                          {data.kelompokD.outputGelombang}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('D')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-deep"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.D ? 'Diterapkan ke Rujukan & Mandat' : 'Terapkan Rujukan & Mandat'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-faint">
                      Tidak ada data rujukan modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'E' && (
                <div className="space-y-3">
                  {data?.kelompokE ? (
                    <>
                      <div className="space-y-2 rounded-md border border-line bg-surface-muted p-3.5 text-xs">
                        <p>
                          <strong className="text-body">Rumah Terlibat:</strong>{' '}
                          {data.kelompokE.rumahTerlibat.join(', ')}
                        </p>
                        <p>
                          <strong className="text-body">Bentuk Kegiatan:</strong>{' '}
                          {data.kelompokE.bentukKegiatan.join(', ')}
                        </p>
                        <p>
                          <strong className="text-body">Lima Area:</strong>{' '}
                          {data.kelompokE.limaArea.join(', ')}
                        </p>
                        <p>
                          <strong className="text-body">Estimasi Durasi:</strong>{' '}
                          {data.kelompokE.durasi}
                        </p>
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() => handleApplyTab('E')}
                          className="inline-flex items-center gap-1.5 rounded-md bg-brand px-3.5 py-1.5 text-xs font-medium text-white hover:bg-brand-deep"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          {appliedTabs.E ? 'Diterapkan ke Siklus Bina' : 'Terapkan Siklus Bina'}
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-faint">
                      Tidak ada data siklus bina modul yang cocok untuk kode/nama materi ini.
                    </p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-muted px-4 py-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:px-5">
          <p className="text-xs text-faint">
            Data baru akan tersimpan ke Supabase setelah Anda klik Terapkan.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-line-strong bg-surface px-3.5 py-2 text-xs font-medium text-body hover:bg-surface-muted"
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
              className="inline-flex items-center gap-1.5 rounded-md bg-brand px-4 py-2 text-xs font-medium text-white hover:bg-brand-deep disabled:opacity-50"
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
