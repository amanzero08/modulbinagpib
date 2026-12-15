import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PERILAKU_KUNCI,
} from '../data/master-data.ts';
import type { AiRecommendationItem, CrosscheckResult } from '../types/form.ts';

interface AiAssistantPanelProps {
  currentStep: number;
  recommendations: AiRecommendationItem[];
  loadingRecommendations: boolean;
  recommendationError: string | null;
  selectedIdsForStep: number[];
  onFetchRecommendations: () => void;
  onApplyRecommendation: (itemId: number) => void;
  crosscheck: CrosscheckResult;
  loadingCrosscheck: boolean;
  crosscheckError: string | null;
  onRunAiCrosscheck: () => void;
  hasEnrichedContext?: boolean;
}

const STEP_RECOMMENDATION_TITLES: Record<number, string> = {
  1: 'Rekomendasi Kemampuan Utama (Top 3)',
  2: 'Rekomendasi Karakter Kristus (Top 3)',
  3: 'Rekomendasi Perilaku Kunci (Top 3)',
};

function resolveRecommendationDisplay(step: number, rec: AiRecommendationItem) {
  if (step === 1) {
    const ku = KEMAMPUAN_UTAMA.find((k) => k.id === rec.id);
    return {
      title: rec.nama || ku?.nama || `Kemampuan Utama #${rec.id}`,
      codeLabel: `KU #${rec.id}`,
      profilId: rec.profilId ?? ku?.profilId,
    };
  }
  if (step === 2) {
    const kar = KARAKTER_KRISTUS.find((k) => k.id === rec.id);
    return {
      title: rec.nama || kar?.nama || `Karakter #${rec.id}`,
      codeLabel: `Karakter #${rec.id}`,
      profilId: undefined,
    };
  }
  const pk = PERILAKU_KUNCI.find((p) => p.id === rec.id);
  return {
    title: rec.nama || pk?.deskripsi || `Perilaku Kunci #${rec.id}`,
    codeLabel: `PK #${rec.id}`,
    profilId: rec.profilId ?? pk?.profilId,
  };
}

export const AiAssistantPanel: React.FC<AiAssistantPanelProps> = ({
  currentStep,
  recommendations,
  loadingRecommendations,
  recommendationError,
  selectedIdsForStep,
  onFetchRecommendations,
  onApplyRecommendation,
  crosscheck,
  loadingCrosscheck,
  crosscheckError,
  onRunAiCrosscheck,
  hasEnrichedContext = false,
}) => {
  const supportsRecommend = currentStep === 1 || currentStep === 2 || currentStep === 3;

  return (
    <aside
      aria-label="Panel Asisten AI dan Crosscheck Konsistensi"
      className="space-y-6 lg:sticky lg:top-24"
    >
      {/* Recommendations Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div>
            <p className="text-xs font-medium text-slate-500">Asisten AI Gemini</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">
              {supportsRecommend
                ? STEP_RECOMMENDATION_TITLES[currentStep]
                : 'Panduan Tahap Ini'}
            </h2>
          </div>
          {supportsRecommend && (
            <button
              type="button"
              disabled={loadingRecommendations}
              onClick={onFetchRecommendations}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {loadingRecommendations ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              )}
              {recommendations.length > 0 ? 'Perbarui' : 'Minta Saran AI'}
            </button>
          )}
        </div>

        <div className="mt-4">
          {supportsRecommend && hasEnrichedContext && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              <span>✨ Rekomendasi diperkaya dengan deskripsi materi</span>
            </div>
          )}
          {!supportsRecommend ? (
            <div className="space-y-2 text-xs leading-relaxed text-slate-600">
              {currentStep === 0 && (
                <p>
                  Lengkapi Kode Modul, Jalur, dan Nama Materi di Bagian 0 terlebih dahulu. Konteks
                  ini digunakan AI untuk memeringkat 3 Kemampuan Utama paling relevan pada Langkah 1.
                </p>
              )}
              {currentStep === 4 && (
                <p>
                  Gunakan tombol <strong>Generate dengan AI</strong> di area form untuk menyusun
                  draf awal keempat dimensi TIK secara otomatis dari pilihan Langkah 1–3, lalu
                  sunting bersama kelompok.
                </p>
              )}
              {currentStep === 5 && (
                <p>
                  Pastikan komposisi Tim Penulis mencakup peran Teologis, Konteks, dan Pembelajaran.
                  Jalankan <strong>Crosscheck AI</strong> di bawah sebelum menekan Submit Form.
                </p>
              )}
            </div>
          ) : loadingRecommendations ? (
            <div className="space-y-3" aria-busy="true" aria-label="Memuat rekomendasi AI">
              {[1, 2, 3].map((i) => (
                <div key={i} className="space-y-2 border-b border-slate-100 pb-3 last:border-b-0 animate-pulse">
                  <div className="h-3.5 w-2/3 rounded bg-slate-200" />
                  <div className="h-3 w-full rounded bg-slate-100" />
                  <div className="h-3 w-4/5 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : recommendationError ? (
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950"
            >
              <p className="font-semibold">AI Sedang Tidak Tersedia</p>
              <p className="mt-1 leading-relaxed text-amber-900">{recommendationError}</p>
              <p className="mt-2 text-amber-800">
                Anda tetap dapat memilih langsung secara manual dari daftar dropdown.
              </p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-xs leading-relaxed text-slate-600">
                Klik <strong>Minta Saran AI</strong> untuk mendapatkan 3 peringkat teratas beserta
                skor kesesuaian dan alasan teologis-pedagogis.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-slate-200">
              {recommendations.map((rec) => {
                const alreadyPicked = selectedIdsForStep.includes(rec.id);
                const resolved = resolveRecommendationDisplay(currentStep, rec);
                return (
                  <li key={`${currentStep}-${rec.id}`} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-500">
                          #{rec.rank} · {resolved.codeLabel}
                          {resolved.profilId ? ` · Profil ${resolved.profilId}` : ''} ·{' '}
                          <span className="font-mono font-semibold text-[#1E3A8A] tabular-nums">
                            {rec.score}%
                          </span>
                        </p>
                        <p className="mt-1 text-xs font-semibold leading-snug text-slate-900">
                          {resolved.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          {rec.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyPicked || selectedIdsForStep.length >= 3}
                        onClick={() => onApplyRecommendation(rec.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          alreadyPicked
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'border border-slate-300 bg-white text-slate-800 hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:opacity-40'
                        }`}
                      >
                        {alreadyPicked ? 'Terpilih' : 'Pilih'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>

      {/* Crosscheck Konsistensi Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {crosscheck.source === 'ai' ? 'Audit AI Gemini' : 'Validasi Struktural Langsung'}
            </p>
            <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">
              Crosscheck Konsistensi
            </h2>
          </div>
          <button
            type="button"
            disabled={loadingCrosscheck}
            onClick={onRunAiCrosscheck}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loadingCrosscheck ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            Crosscheck AI
          </button>
        </div>

        <div className="mt-4">
          {supportsRecommend && hasEnrichedContext && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800">
              <span>✨ Rekomendasi diperkaya dengan deskripsi materi</span>
            </div>
          )}
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-slate-600">Skor Keseluruhan</span>
            <span
              className={`font-mono text-2xl font-semibold tabular-nums ${
                crosscheck.overallScore >= 80
                  ? 'text-emerald-700'
                  : crosscheck.overallScore >= 60
                  ? 'text-amber-700'
                  : 'text-red-700'
              }`}
            >
              {crosscheck.overallScore}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full transition-all duration-300 ${
                crosscheck.overallScore >= 80
                  ? 'bg-emerald-600'
                  : crosscheck.overallScore >= 60
                  ? 'bg-amber-500'
                  : 'bg-red-600'
              }`}
              style={{ width: `${crosscheck.overallScore}%` }}
            />
          </div>

          {crosscheckError && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
              {crosscheckError}
            </p>
          )}

          <ul className="mt-4 divide-y divide-slate-100">
            {crosscheck.checks.map((item, idx) => (
              <li key={`${item.type}-${idx}`} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start gap-2.5">
                  {item.status === 'pass' ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : item.status === 'fail' ? (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-600"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 text-xs">
                    <p className="font-medium text-slate-900">
                      <span className="mr-1.5 font-mono text-[11px] uppercase text-slate-500">
                        {item.status === 'pass'
                          ? 'Sesuai'
                          : item.status === 'fail'
                          ? 'Perlu Perbaikan'
                          : 'Perhatian'}
                      </span>
                      {item.message}
                    </p>
                    {item.suggestion && (
                      <p className="mt-1 leading-relaxed text-slate-600">
                        Saran: {item.suggestion}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 flex items-center gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            Target konsistensi lokakarya minimal 80% (KU → Karakter → PK → TIK).
          </p>
        </div>
      </section>
    </aside>
  );
};
