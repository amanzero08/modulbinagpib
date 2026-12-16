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
      className="space-y-4 sm:space-y-6 lg:sticky lg:top-24"
    >
      {/* Recommendations Card */}
      <section className="ai-panel p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 border-b border-brand-line/70 pb-3.5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-micro font-semibold uppercase tracking-wider text-brand">
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              Asisten AI Gemini
            </p>
            <h2 className="mt-1 text-lg font-semibold text-ink">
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
              className="btn-secondary border-brand-line px-3 py-1.5 text-xs font-semibold text-brand hover:border-brand hover:bg-surface"
            >
              {loadingRecommendations ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              )}
              {recommendations.length > 0 ? 'Perbarui' : 'Minta Saran AI'}
            </button>
          )}
        </div>

        <div className="mt-4">
          {supportsRecommend && hasEnrichedContext && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-warning-line bg-warning-soft px-2.5 py-1 text-micro font-medium text-warning-deep">
              <span>✨ Rekomendasi diperkaya dengan deskripsi materi</span>
            </div>
          )}
          {!supportsRecommend ? (
            <div className="space-y-2 text-[13px] leading-relaxed text-body">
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
                <div key={i} className="space-y-2 border-b border-line-soft pb-3 last:border-b-0 animate-pulse">
                  <div className="h-3.5 w-2/3 rounded bg-skeleton" />
                  <div className="h-3 w-full rounded bg-surface-sunken" />
                  <div className="h-3 w-4/5 rounded bg-surface-sunken" />
                </div>
              ))}
            </div>
          ) : recommendationError ? (
            <div
              role="alert"
              className="rounded-md border border-warning-line bg-warning-soft p-3.5 text-xs text-warning-ink"
            >
              <p className="font-semibold">AI Sedang Tidak Tersedia</p>
              <p className="mt-1 leading-relaxed text-warning-ink">{recommendationError}</p>
              <p className="mt-2 text-warning-deep">
                Anda tetap dapat memilih langsung secara manual dari daftar dropdown.
              </p>
            </div>
          ) : recommendations.length === 0 ? (
            <div className="py-4 text-center">
              <p className="text-xs leading-relaxed text-muted">
                Klik <strong>Minta Saran AI</strong> untuk mendapatkan 3 peringkat teratas beserta
                skor kesesuaian dan alasan teologis-pedagogis.
              </p>
            </div>
          ) : (
            <ol className="divide-y divide-line">
              {recommendations.map((rec) => {
                const alreadyPicked = selectedIdsForStep.includes(rec.id);
                const resolved = resolveRecommendationDisplay(currentStep, rec);
                return (
                  <li key={`${currentStep}-${rec.id}`} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-faint">
                          #{rec.rank} · {resolved.codeLabel}
                          {resolved.profilId ? ` · Profil ${resolved.profilId}` : ''} ·{' '}
                          <span className="font-mono font-semibold text-brand tabular-nums">
                            {rec.score}%
                          </span>
                        </p>
                        <p className="mt-1 text-xs font-semibold leading-snug text-ink">
                          {resolved.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {rec.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={alreadyPicked || selectedIdsForStep.length >= 3}
                        onClick={() => onApplyRecommendation(rec.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          alreadyPicked
                            ? 'bg-success-soft text-success-deep'
                            : 'border border-line-strong bg-surface text-ink-soft hover:border-brand hover:text-brand disabled:opacity-40'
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
      <section className="rounded-lg border border-line bg-surface p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-3.5">
          <div>
            <p className="text-xs font-medium text-faint">
              {crosscheck.source === 'ai' ? 'Audit AI Gemini' : 'Validasi Struktural Langsung'}
            </p>
            <h2 className="mt-0.5 text-lg font-semibold text-ink">
              Crosscheck Konsistensi
            </h2>
          </div>
          <button
            type="button"
            disabled={loadingCrosscheck}
            onClick={onRunAiCrosscheck}
            className="btn-secondary px-3 py-1.5 text-xs"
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
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-muted">Skor Keseluruhan</span>
            <span
              className={`font-mono text-2xl font-semibold tabular-nums ${
                crosscheck.overallScore >= 80
                  ? 'text-success-strong'
                  : crosscheck.overallScore >= 60
                  ? 'text-warning-strong'
                  : 'text-danger-strong'
              }`}
            >
              {crosscheck.overallScore}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-sunken">
            <div
              className={`h-full transition-all duration-300 ${
                crosscheck.overallScore >= 80
                  ? 'bg-success'
                  : crosscheck.overallScore >= 60
                  ? 'bg-warning-fill'
                  : 'bg-danger'
              }`}
              style={{ width: `${crosscheck.overallScore}%` }}
            />
          </div>

          {crosscheckError && (
            <p className="mt-3 rounded-md border border-warning-line bg-warning-soft p-2.5 text-xs text-warning-ink">
              {crosscheckError}
            </p>
          )}

          <ul className="mt-4 divide-y divide-line-soft">
            {crosscheck.checks.map((item, idx) => (
              <li key={`${item.type}-${idx}`} className="py-2.5 first:pt-0 last:pb-0">
                <div className="flex items-start gap-2.5">
                  {item.status === 'pass' ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-success-strong"
                      aria-hidden="true"
                    />
                  ) : item.status === 'fail' ? (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-danger"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 text-xs">
                    <p className="font-medium text-ink">
                      <span className="mr-1.5 font-mono text-micro uppercase text-faint">
                        {item.status === 'pass'
                          ? 'Sesuai'
                          : item.status === 'fail'
                          ? 'Perlu Perbaikan'
                          : 'Perhatian'}
                      </span>
                      {item.message}
                    </p>
                    {item.suggestion && (
                      <p className="mt-1 leading-relaxed text-muted">
                        Saran: {item.suggestion}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <p className="mt-4 flex items-center gap-1.5 border-t border-line-soft pt-3 text-micro text-faint">
            <ShieldCheck className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />
            Target konsistensi lokakarya minimal 80% (KU → Karakter → PK → TIK).
          </p>
        </div>
      </section>
    </aside>
  );
};
