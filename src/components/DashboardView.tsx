import React, { useDeferredValue, useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  FileDown,
  FileText,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { computeCompletionPercent, runStructuralCrosscheck } from '../lib/form-logic.ts';
import { downloadFormJson } from '../lib/json-export.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { JalurMateri, WorkshopForm } from '../types/form.ts';

interface DashboardViewProps {
  forms: WorkshopForm[];
  loading: boolean;
  onOpenForm: (formId: string) => void;
  onCreateNew: () => void;
  onDuplicateForm: (form: WorkshopForm) => void;
  onDeleteForm: (formId: string) => void;
}

const JALUR_OPTIONS: Array<'Semua' | JalurMateri> = [
  'Semua',
  'Inti',
  'Kategorial',
  'Fungsional',
  'Area',
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  forms,
  loading,
  onOpenForm,
  onCreateNew,
  onDuplicateForm,
  onDeleteForm,
}) => {
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const [jalurFilter, setJalurFilter] = useState<'Semua' | JalurMateri>('Semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'draft' | 'submitted'>('semua');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Derived metrics are computed once per `forms` change, not on every filter/search render.
  const derivedByForm = useMemo(() => {
    const map = new Map<
      string,
      {
        progress: number;
        crosscheck: ReturnType<typeof runStructuralCrosscheck>;
        activeMembers: WorkshopForm['anggotaTim'];
      }
    >();
    for (const f of forms) {
      map.set(f.id, {
        progress: computeCompletionPercent(f),
        crosscheck: f.lastCrosscheck ?? runStructuralCrosscheck(f),
        activeMembers: f.anggotaTim.filter((m) => m.nama.trim()),
      });
    }
    return map;
  }, [forms]);

  const stats = useMemo(() => {
    const total = forms.length;
    const submitted = forms.filter((f) => f.step5.status === 'submitted').length;
    const draft = total - submitted;
    const avgScore =
      total > 0
        ? Math.round(
            forms.reduce(
              (acc, f) => acc + (derivedByForm.get(f.id)?.crosscheck.overallScore ?? 0),
              0
            ) / total
          )
        : 0;
    return { total, submitted, draft, avgScore };
  }, [forms, derivedByForm]);

  const filteredForms = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return forms.filter((f) => {
      if (jalurFilter !== 'Semua' && f.jalur !== jalurFilter) return false;
      if (statusFilter !== 'semua' && f.step5.status !== statusFilter) return false;
      if (!q) return true;
      const memberNames = f.anggotaTim.map((m) => `${m.nama} ${m.jemaat}`).join(' ').toLowerCase();
      return (
        f.kode.toLowerCase().includes(q) ||
        f.namaMateri.toLowerCase().includes(q) ||
        f.jalur.toLowerCase().includes(q) ||
        memberNames.includes(q)
      );
    });
  }, [forms, deferredSearch, jalurFilter, statusFilter]);

  return (
    <main className="mx-auto max-w-app px-4 py-5 pb-24 sm:px-6 sm:py-8 sm:pb-8 lg:px-8">
      {/* Institutional Hero Header */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-brand-line/70 bg-gradient-to-br from-surface via-surface to-brand-soft/70 p-4 shadow-xs sm:gap-6 sm:p-8 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="inline-flex max-w-full items-start gap-2 rounded-xl border border-brand-line bg-surface px-2.5 py-1 text-[10px] leading-snug font-semibold text-brand sm:items-center sm:rounded-full sm:px-3 sm:text-micro">
            <span className="sm:hidden">PPSDI-PPK GPIB · PKUPPG III (2026–2046)</span>
            <span className="hidden sm:inline">
              Departemen PPSDI-PPK · Bidang IV Majelis Sinode GPIB · PKUPPG III (2026–2046)
            </span>
          </p>
          <h1 className="mt-3 font-display text-[26px] leading-tight font-bold tracking-tight text-ink sm:text-4xl">
            Lokakarya Kolaboratif Modul–Materi Bina GPIB
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-body sm:hidden">
            Ruang kerja kelompok untuk merancang Modul–Materi Bina GPIB secara kolaboratif dengan
            Asisten AI, ekspor PDF/JSON, dan akses offline.
          </p>
          <p className="mt-3 hidden max-w-2xl text-[15px] leading-relaxed text-body sm:block">
            Ruang kerja digital kelompok untuk merancang keterkaitan Kemampuan Utama, Karakter
            Kristus, Perilaku Kunci, Tujuan Instruksional Khusus (TIK), hingga usulan Tim Penulis
            secara real-time dengan dukungan Asisten AI dan penyimpanan Supabase Cloud.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="btn-secondary w-full px-4 py-2.5 sm:w-auto"
            >
              <Download className="h-4 w-4 text-brand" aria-hidden="true" />
              Pasang Aplikasi
            </button>
          )}
        </div>
      </section>

      {/* 4-Column KPI Cards */}
      <section
        aria-label="Ringkasan progres lokakarya"
        className="mt-4 grid grid-cols-2 gap-2.5 sm:mt-6 sm:grid-cols-4 sm:gap-4"
      >
        <div className="card-panel p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-faint sm:text-xs">Total Materi Kelompok</p>
          <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums sm:mt-1.5 sm:text-2xl">
            {stats.total}
          </p>
        </div>
        <div className="card-panel p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-faint sm:text-xs">Draft Aktif</p>
          <p className="mt-1 font-mono text-xl font-bold text-warning-strong tabular-nums sm:mt-1.5 sm:text-2xl">
            {stats.draft}
          </p>
        </div>
        <div className="card-panel p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-faint sm:text-xs">Telah Disubmit</p>
          <p className="mt-1 font-mono text-xl font-bold text-success-strong tabular-nums sm:mt-1.5 sm:text-2xl">
            {stats.submitted}
          </p>
        </div>
        <div className="card-panel p-3.5 sm:p-4">
          <p className="text-[11px] font-medium text-faint sm:text-xs">Rata-rata Konsistensi</p>
          <p className="mt-1 font-mono text-xl font-bold text-brand tabular-nums sm:mt-1.5 sm:text-2xl">
            {stats.avgScore}%
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="mt-4 flex flex-col gap-3 sm:mt-6 sm:gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari kode modul, nama materi, atau anggota tim"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode modul (F4), nama materi, atau anggota tim..."
            className="field py-2.5 pl-9 pr-3 sm:py-2"
          />
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
          <div
            role="group"
            aria-label="Filter jalur materi"
            className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-surface-sunken p-1 sm:w-auto sm:rounded-md"
          >
            {JALUR_OPTIONS.map((jalur) => (
              <button
                key={jalur}
                type="button"
                onClick={() => setJalurFilter(jalur)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  jalurFilter === jalur
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {jalur}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter status pengajuan"
            className="scrollbar-none flex w-full items-center gap-1 overflow-x-auto rounded-xl bg-surface-sunken p-1 sm:w-auto sm:rounded-md"
          >
            {(
              [
                { value: 'semua', label: 'Semua Status' },
                { value: 'draft', label: 'Draft' },
                { value: 'submitted', label: 'Submitted' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === opt.value
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Form List — mobile cards + desktop table */}
      <section className="mt-4 sm:mt-6 lg:overflow-hidden lg:rounded-lg lg:border lg:border-line lg:bg-surface">
        {loading ? (
          <div className="divide-y divide-line rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:rounded-none lg:border-0">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4 py-4 animate-pulse">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="h-4 w-40 rounded bg-skeleton sm:w-56" />
                  <div className="h-3 w-full max-w-[220px] rounded bg-surface-sunken sm:w-80" />
                </div>
                <div className="hidden h-8 w-28 rounded bg-skeleton sm:block" />
              </div>
            ))}
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-surface px-6 py-16 text-center lg:rounded-none lg:border-0">
            <FileText className="h-10 w-10 text-line-strong" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-ink">
              Belum ada materi yang cocok
            </h2>
            <p className="mt-1 max-w-md text-sm text-faint">
              Ubah kata kunci pencarian atau filter, atau mulai materi kerja kelompok baru untuk
              materi bina GPIB.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="btn-primary mt-5"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat Materi Pertama
            </button>
          </div>
        ) : (
          <>
            {/* Mobile-native iOS inset cards */}
            <div className="space-y-3 lg:hidden">
              {filteredForms.map((form) => {
                const derived = derivedByForm.get(form.id);
                const progress = derived?.progress ?? computeCompletionPercent(form);
                const crosscheck =
                  derived?.crosscheck ?? form.lastCrosscheck ?? runStructuralCrosscheck(form);
                const activeMembers =
                  derived?.activeMembers ?? form.anggotaTim.filter((m) => m.nama.trim());
                const isSubmitted = form.step5.status === 'submitted';
                const score = crosscheck.overallScore;

                return (
                  <article
                    key={form.id}
                    className="rounded-2xl border border-line/80 bg-surface p-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenForm(form.id)}
                        className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-brand">
                            {form.kode || 'TANPA KODE'}
                          </span>
                          <span className="text-[11px] font-medium text-faint">{form.jalur}</span>
                          {form.status === 'Dihapus' && (
                            <span className="rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-semibold text-danger-strong">
                              Dihapus
                            </span>
                          )}
                        </div>
                        <h2 className="mt-2 font-display text-[19px] leading-snug font-semibold tracking-tight text-ink">
                          {form.namaMateri || 'Materi Belum Diberi Nama'}
                        </h2>
                        <p className="mt-1 text-[11px] text-faint">
                          Diperbarui{' '}
                          {new Date(form.updatedAt).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </button>
                      <span
                        className={`badge shrink-0 ${isSubmitted ? 'badge-success' : 'badge-warning'}`}
                      >
                        {isSubmitted ? 'Submitted' : 'Draft'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                      <Users className="h-3.5 w-3.5 shrink-0 text-subtle" aria-hidden="true" />
                      {activeMembers.length > 0 ? (
                        <span className="min-w-0 truncate">
                          <span className="font-medium text-ink-soft">
                            {activeMembers[0].nama}
                            {activeMembers.length > 1
                              ? ` +${activeMembers.length - 1} lainnya`
                              : ''}
                          </span>
                          {activeMembers[0].jemaat ? (
                            <span className="text-faint"> · {activeMembers[0].jemaat}</span>
                          ) : null}
                        </span>
                      ) : (
                        <span className="text-subtle">Belum ada anggota tim</span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[10px] font-semibold tracking-wider text-faint uppercase">
                            Progres
                          </span>
                          <span className="font-mono text-xs font-semibold text-ink tabular-nums">
                            {progress}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                          <div
                            className="h-full rounded-full bg-brand transition-[width] duration-500"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-[10px] font-semibold tracking-wider text-faint uppercase">
                            Konsistensi
                          </span>
                          <span
                            className={`font-mono text-xs font-semibold tabular-nums ${
                              score >= 80
                                ? 'text-success-strong'
                                : score >= 60
                                ? 'text-warning-strong'
                                : 'text-danger-strong'
                            }`}
                          >
                            {score}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                          <div
                            className={`h-full rounded-full ${
                              score >= 80
                                ? 'bg-success'
                                : score >= 60
                                ? 'bg-warning-fill'
                                : 'bg-danger'
                            }`}
                            style={{ width: `${score}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenForm(form.id)}
                        className="btn-primary min-h-10 flex-1 px-3 text-xs active:scale-[0.98]"
                      >
                        Buka
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Unduh PDF untuk ${form.kode || form.namaMateri}`}
                        title="Unduh PDF"
                        onClick={() => {
                          void import('../lib/pdf-export.ts')
                            .then((mod) => mod.downloadFormPdf(form))
                            .catch((err) => {
                              console.error('PDF download failed:', err);
                              const msg = err instanceof Error ? err.message : String(err ?? '');
                              if (/Failed to fetch dynamically imported module|Importing a module script failed/i.test(msg)) {
                                window.location.reload();
                              } else {
                                window.alert('Gagal mengunduh PDF. Silakan muat ulang halaman.');
                              }
                            });
                        }}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-faint transition-colors active:bg-surface-sunken"
                      >
                        <FileDown className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Ekspor JSON untuk ${form.kode || form.namaMateri}`}
                        title="Ekspor JSON"
                        onClick={() => downloadFormJson(form)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-faint transition-colors active:bg-surface-sunken"
                      >
                        <Download className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Duplikat form ${form.kode || form.namaMateri}`}
                        title="Duplikat Form"
                        onClick={() => onDuplicateForm(form)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-faint transition-colors active:bg-surface-sunken"
                      >
                        <Copy className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Hapus form ${form.kode || form.namaMateri}`}
                        title="Hapus Form"
                        onClick={() =>
                          setPendingDeleteId(pendingDeleteId === form.id ? null : form.id)
                        }
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-subtle transition-colors active:bg-danger-soft active:text-danger-strong"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    {pendingDeleteId === form.id && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-danger-line bg-danger-soft px-3 py-2.5 text-xs text-danger-ink">
                        <span className="font-medium">Hapus materi ini?</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteForm(form.id);
                              setPendingDeleteId(null);
                            }}
                            className="rounded-lg bg-danger px-3 py-1.5 font-semibold text-white active:scale-95"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="rounded-lg border border-line bg-surface px-3 py-1.5 font-medium text-muted active:scale-95"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-surface-muted text-micro font-semibold tracking-wider text-faint uppercase">
                  <th className="px-5 py-3.5">Kode & Materi</th>
                  <th className="px-4 py-3.5">Jalur & Status Materi</th>
                  <th className="px-4 py-3.5">Kelompok</th>
                  <th className="px-4 py-3.5 text-right">Progres</th>
                  <th className="px-4 py-3.5 text-right">Konsistensi</th>
                  <th className="px-4 py-3.5">Pengajuan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filteredForms.map((form) => {
                  const derived = derivedByForm.get(form.id);
                  const progress = derived?.progress ?? computeCompletionPercent(form);
                  const crosscheck =
                    derived?.crosscheck ?? form.lastCrosscheck ?? runStructuralCrosscheck(form);
                  const activeMembers =
                    derived?.activeMembers ?? form.anggotaTim.filter((m) => m.nama.trim());
                  const isSubmitted = form.step5.status === 'submitted';

                  return (
                    <tr
                      key={form.id}
                      className="transition-colors hover:bg-surface-muted/80"
                    >
                      <td className="px-5 py-4 align-top">
                        <button
                          type="button"
                          onClick={() => onOpenForm(form.id)}
                          className="group text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-xs font-semibold text-brand">
                              {form.kode || 'TANPA KODE'}
                            </span>
                            <span className="font-semibold text-ink group-hover:text-brand group-hover:underline">
                              {form.namaMateri || 'Materi Belum Diberi Nama'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-faint">
                            Diperbarui{' '}
                            {new Date(form.updatedAt).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </button>
                      </td>

                      <td className="px-4 py-4 align-top text-xs text-muted">
                        <span className="font-medium text-ink-soft">{form.jalur}</span>
                        <span className="mx-1.5 text-line-strong" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            form.status === 'Dihapus' ? 'font-medium text-danger-strong' : ''
                          }
                        >
                          {form.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top text-xs text-muted">
                        {activeMembers.length > 0 ? (
                          <div>
                            <p className="font-medium text-ink-soft">
                              {activeMembers[0].nama}
                              {activeMembers.length > 1
                                ? ` +${activeMembers.length - 1} lainnya`
                                : ''}
                            </p>
                            <p className="text-faint">{activeMembers[0].jemaat}</p>
                          </div>
                        ) : (
                          <span className="text-subtle">Belum diisi</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top text-right font-mono text-xs font-medium text-ink-soft tabular-nums">
                        {progress}%
                      </td>

                      <td className="px-4 py-4 align-top text-right font-mono text-xs font-semibold tabular-nums">
                        <span
                          className={
                            crosscheck.overallScore >= 80
                              ? 'text-success-strong'
                              : crosscheck.overallScore >= 60
                              ? 'text-warning-strong'
                              : 'text-danger-strong'
                          }
                        >
                          {crosscheck.overallScore}%
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top text-xs">
                        <span
                          className={`badge ${isSubmitted ? 'badge-success' : 'badge-warning'}`}
                        >
                          {isSubmitted ? 'Submitted' : 'Draft'}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenForm(form.id)}
                            className="btn-secondary px-2.5 py-1.5 text-xs"
                          >
                            Buka
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Unduh PDF untuk ${form.kode || form.namaMateri}`}
                            title="Unduh PDF"
                            onClick={() => {
                              void import('../lib/pdf-export.ts').then((mod) =>
                                mod.downloadFormPdf(form)
                              );
                            }}
                            className="rounded-md p-1.5 text-faint hover:bg-surface-sunken hover:text-ink"
                          >
                            <FileDown className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Ekspor JSON untuk ${form.kode || form.namaMateri}`}
                            title="Ekspor JSON"
                            onClick={() => downloadFormJson(form)}
                            className="rounded-md p-1.5 text-faint hover:bg-surface-sunken hover:text-ink"
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Duplikat form ${form.kode || form.namaMateri}`}
                            title="Duplikat Form"
                            onClick={() => onDuplicateForm(form)}
                            className="rounded-md p-1.5 text-faint hover:bg-surface-sunken hover:text-ink"
                          >
                            <Copy className="h-4 w-4" />
                          </button>

                          {pendingDeleteId === form.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteForm(form.id);
                                  setPendingDeleteId(null);
                                }}
                                className="rounded-md bg-danger px-2 py-1 text-xs font-medium text-white hover:bg-danger-strong whitespace-nowrap"
                              >
                                Hapus?
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="rounded-md border border-line px-2 py-1 text-xs text-muted hover:bg-surface-sunken"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Hapus form ${form.kode || form.namaMateri}`}
                              title="Hapus Form"
                              onClick={() => setPendingDeleteId(form.id)}
                              className="rounded-md p-1.5 text-subtle hover:bg-danger-soft hover:text-danger-strong"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </>
        )}
      </section>

      {/* Mobile-native extended FAB */}
      <button
        type="button"
        onClick={onCreateNew}
        className="fixed right-4 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-30 inline-flex items-center gap-2 rounded-2xl bg-brand px-4 py-3.5 text-sm font-semibold text-surface shadow-lg shadow-brand/25 transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:hidden"
      >
        <Plus className="h-5 w-5" aria-hidden="true" />
        Buat Materi
      </button>
    </main>
  );
};
