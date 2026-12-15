import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Copy,
  Download,
  FileDown,
  FileText,
  Plus,
  Search,
  Server,
  Trash2,
} from 'lucide-react';
import { computeCompletionPercent, runStructuralCrosscheck } from '../lib/form-logic.ts';
import { downloadFormJson, downloadFormPdf } from '../lib/pdf-export.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import type { JalurMateri, WorkshopForm } from '../types/form.ts';

interface DashboardViewProps {
  forms: WorkshopForm[];
  loading: boolean;
  onOpenForm: (formId: string) => void;
  onCreateNew: () => void;
  onDuplicateForm: (form: WorkshopForm) => void;
  onDeleteForm: (formId: string) => void;
  onOpenDockerGuide: () => void;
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
  onOpenDockerGuide,
}) => {
  const [search, setSearch] = useState('');
  const [jalurFilter, setJalurFilter] = useState<'Semua' | JalurMateri>('Semua');
  const [statusFilter, setStatusFilter] = useState<'semua' | 'draft' | 'submitted'>('semua');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  const stats = useMemo(() => {
    const total = forms.length;
    const submitted = forms.filter((f) => f.step5.status === 'submitted').length;
    const draft = total - submitted;
    const avgScore =
      total > 0
        ? Math.round(
            forms.reduce((acc, f) => {
              const score = f.lastCrosscheck?.overallScore ?? runStructuralCrosscheck(f).overallScore;
              return acc + score;
            }, 0) / total
          )
        : 0;
    return { total, submitted, draft, avgScore };
  }, [forms]);

  const filteredForms = useMemo(() => {
    const q = search.trim().toLowerCase();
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
  }, [forms, search, jalurFilter, statusFilter]);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Institutional Hero Header */}
      <section className="flex flex-col justify-between gap-6 border-b border-slate-200 pb-8 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            Departemen PPSDI-PPK · Bidang IV Majelis Sinode GPIB · PKUPPG III (2026–2046)
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Lokakarya Kolaboratif Modul–Materi Bina GPIB
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
            Ruang kerja digital kelompok untuk merancang keterkaitan Kemampuan Utama, Karakter
            Kristus, Perilaku Kunci, Tujuan Instruksional Khusus (TIK), hingga usulan Tim Penulis
            secara real-time dengan dukungan Asisten AI dan penyimpanan Supabase di Docker.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={() => void install()}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
              Pasang Aplikasi Desktop
            </button>
          )}
          <button
            type="button"
            onClick={onOpenDockerGuide}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Server className="h-4 w-4 text-slate-600" aria-hidden="true" />
            Panduan Supabase Docker
          </button>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Buat Form Kelompok
          </button>
        </div>
      </section>

      {/* 4-Column Flat KPI Strip */}
      <section
        aria-label="Ringkasan progres lokakarya"
        className="grid grid-cols-2 divide-y divide-slate-200 border-b border-slate-200 py-5 sm:grid-cols-4 sm:divide-x sm:divide-y-0"
      >
        <div className="px-4 py-2 first:pl-0">
          <p className="text-xs font-medium text-slate-500">Total Form Kelompok</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="px-4 py-2">
          <p className="text-xs font-medium text-slate-500">Draft Aktif</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-amber-700 tabular-nums">
            {stats.draft}
          </p>
        </div>
        <div className="px-4 py-2">
          <p className="text-xs font-medium text-slate-500">Telah Disubmit</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {stats.submitted}
          </p>
        </div>
        <div className="px-4 py-2">
          <p className="text-xs font-medium text-slate-500">Rata-rata Konsistensi</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-[#1E3A8A] tabular-nums">
            {stats.avgScore}%
          </p>
        </div>
      </section>

      {/* Filter & Search Toolbar */}
      <section className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Cari kode modul, nama materi, atau anggota tim"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode modul (F4), nama materi, atau anggota tim..."
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Filter jalur materi"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {JALUR_OPTIONS.map((jalur) => (
              <button
                key={jalur}
                type="button"
                onClick={() => setJalurFilter(jalur)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  jalurFilter === jalur
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {jalur}
              </button>
            ))}
          </div>

          <div
            role="group"
            aria-label="Filter status pengajuan"
            className="flex items-center gap-1 rounded-lg bg-slate-100 p-1"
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
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Form List Table (Desktop-First High Density) */}
      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="divide-y divide-slate-200 p-6">
            {[1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between py-4 animate-pulse">
                <div className="space-y-2">
                  <div className="h-4 w-56 rounded bg-slate-200" />
                  <div className="h-3 w-80 rounded bg-slate-100" />
                </div>
                <div className="h-8 w-28 rounded bg-slate-200" />
              </div>
            ))}
          </div>
        ) : filteredForms.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FileText className="h-10 w-10 text-slate-300" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
              Belum ada form yang cocok
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              Ubah kata kunci pencarian atau filter, atau mulai form kerja kelompok baru untuk
              materi bina GPIB.
            </p>
            <button
              type="button"
              onClick={onCreateNew}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Buat Form Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">Kode & Materi</th>
                  <th className="px-4 py-3.5">Jalur & Status Materi</th>
                  <th className="px-4 py-3.5">Kelompok</th>
                  <th className="px-4 py-3.5 text-right">Progres</th>
                  <th className="px-4 py-3.5 text-right">Konsistensi</th>
                  <th className="px-4 py-3.5">Pengajuan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredForms.map((form) => {
                  const progress = computeCompletionPercent(form);
                  const crosscheck =
                    form.lastCrosscheck ?? runStructuralCrosscheck(form);
                  const activeMembers = form.anggotaTim.filter((m) => m.nama.trim());
                  const isSubmitted = form.step5.status === 'submitted';

                  return (
                    <tr
                      key={form.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4 align-top">
                        <button
                          type="button"
                          onClick={() => onOpenForm(form.id)}
                          className="group text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
                        >
                          <div className="flex items-baseline gap-2.5">
                            <span className="font-mono text-xs font-semibold text-[#1E3A8A]">
                              {form.kode || 'TANPA KODE'}
                            </span>
                            <span className="font-semibold text-slate-900 group-hover:text-[#1E3A8A] group-hover:underline">
                              {form.namaMateri || 'Materi Belum Diberi Nama'}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">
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

                      <td className="px-4 py-4 align-top text-xs text-slate-600">
                        <span className="font-medium text-slate-800">{form.jalur}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            form.status === 'Dihapus' ? 'font-medium text-red-700' : ''
                          }
                        >
                          {form.status}
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top text-xs text-slate-600">
                        {activeMembers.length > 0 ? (
                          <div>
                            <p className="font-medium text-slate-800">
                              {activeMembers[0].nama}
                              {activeMembers.length > 1
                                ? ` +${activeMembers.length - 1} lainnya`
                                : ''}
                            </p>
                            <p className="text-slate-500">{activeMembers[0].jemaat}</p>
                          </div>
                        ) : (
                          <span className="text-slate-400">Belum diisi</span>
                        )}
                      </td>

                      <td className="px-4 py-4 align-top text-right font-mono text-xs font-medium text-slate-800 tabular-nums">
                        {progress}%
                      </td>

                      <td className="px-4 py-4 align-top text-right font-mono text-xs font-semibold tabular-nums">
                        <span
                          className={
                            crosscheck.overallScore >= 80
                              ? 'text-emerald-700'
                              : crosscheck.overallScore >= 60
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }
                        >
                          {crosscheck.overallScore}%
                        </span>
                      </td>

                      <td className="px-4 py-4 align-top text-xs">
                        <span
                          className={`font-medium ${
                            isSubmitted ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {isSubmitted ? 'Submitted' : 'Draft'}
                        </span>
                      </td>

                      <td className="px-5 py-4 align-top">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenForm(form.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:border-blue-900 hover:text-[#1E3A8A] whitespace-nowrap shrink-0"
                          >
                            Buka
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Unduh PDF untuk ${form.kode || form.namaMateri}`}
                            title="Unduh PDF"
                            onClick={() => downloadFormPdf(form)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <FileDown className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Ekspor JSON untuk ${form.kode || form.namaMateri}`}
                            title="Ekspor JSON"
                            onClick={() => downloadFormJson(form)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            aria-label={`Duplikat form ${form.kode || form.namaMateri}`}
                            title="Duplikat Form"
                            onClick={() => onDuplicateForm(form)}
                            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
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
                                className="rounded-md bg-red-600 px-2 py-1 text-xs font-medium text-white hover:bg-red-700 whitespace-nowrap"
                              >
                                Hapus?
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDeleteId(null)}
                                className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-100"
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
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-700"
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
        )}
      </section>
    </main>
  );
};
