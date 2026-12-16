import React, { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { PERILAKU_KUNCI, PROFIL_PEMIMPIN } from '../../data/master-data.ts';
import {
  deriveSelectedProfilIds,
  getFilteredPerilakuKunci,
  getSelectedKarakterIds,
  getSelectedPkIds,
} from '../../lib/form-logic.ts';
import {
  getT2IndicatorsForSelection,
  rankPkT1ForKarakters,
} from '../../lib/matrix-scoring.ts';
import type { AiRecommendationItem, WorkshopForm } from '../../types/form.ts';

interface Langkah3FormProps {
  form: WorkshopForm;
  recommendations: AiRecommendationItem[];
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
}

const SLOTS: Array<{ key: 'pkId1' | 'pkId2' | 'pkId3'; label: string; required: boolean }> = [
  { key: 'pkId1', label: 'Pilihan 1 — Perilaku Kunci Utama', required: true },
  { key: 'pkId2', label: 'Pilihan 2 — Perilaku Kunci Pendukung (Opsional)', required: false },
  { key: 'pkId3', label: 'Pilihan 3 — Perilaku Kunci Tambahan (Opsional)', required: false },
];

export const Langkah3Form: React.FC<Langkah3FormProps> = ({
  form,
  recommendations,
  onChange,
}) => {
  const [showAllProfils, setShowAllProfils] = useState(false);

  const selectedProfilIds = deriveSelectedProfilIds(form.step1);
  const selectedKarakterIds = getSelectedKarakterIds(form.step2);
  const availablePks = getFilteredPerilakuKunci(form.step1, showAllProfils);
  const selectedPkIds = getSelectedPkIds(form.step3);
  const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));
  const recMap = new Map(recommendations.map((r) => [r.id, r]));
  const matrixScoreMap = new Map(
    rankPkT1ForKarakters(selectedKarakterIds).map((item) => [item.pkT1Id, item])
  );
  const t2Indicators = getT2IndicatorsForSelection(selectedPkIds, selectedKarakterIds);

  const visibleProfilGroups = showAllProfils || selectedProfilIds.length === 0
    ? PROFIL_PEMIMPIN
    : PROFIL_PEMIMPIN.filter((p) => selectedProfilIds.includes(p.id));

  const handleSelect = (slotKey: 'pkId1' | 'pkId2' | 'pkId3', rawVal: string) => {
    const parsed = rawVal ? Number(rawVal) : null;
    onChange((prev) => ({
      ...prev,
      step3: {
        ...prev.step3,
        [slotKey]: parsed,
      },
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2.5 border-b border-line pb-4 sm:space-y-3 sm:pb-5">
        <p className="eyebrow">
          Langkah 3 dari 5 · {availablePks.length} dari 49 Perilaku Kunci ditampilkan
        </p>
        <h2 className="text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
          Perilaku Kunci (PK)
        </h2>
        <div className="prompt-callout">
          Pilih maksimal 3 Perilaku Kunci yang paling nyata dan terukur terlihat setelah peserta
          mengikuti materi bina ini.
        </div>
      </div>

      {/* Contextual Tip Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-lg border border-line bg-surface-muted p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-body">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          <div>
            <p className="font-semibold text-ink">
              Tips: Mulailah dari profil yang kelompok pilih di Langkah 1.
            </p>
            <p className="mt-0.5 text-muted">
              {selectedProfilIds.length > 0
                ? `Filter otomatis aktif untuk Profil ${selectedProfilIds.join(', ')} (${availablePks.length} PK tersedia).`
                : 'Belum ada Kemampuan Utama dipilih di Langkah 1, sehingga seluruh 49 PK ditampilkan.'}
            </p>
          </div>
        </div>
        {selectedProfilIds.length > 0 && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-body whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={showAllProfils}
              onChange={(e) => setShowAllProfils(e.target.checked)}
              className="h-4 w-4 accent-brand"
            />
            Tampilkan semua 49 PK
          </label>
        )}
      </div>

      <div className="divide-y divide-line">
        {SLOTS.map(({ key, label, required }) => {
          const currentValue = form.step3[key];
          const chosenPk = currentValue
            ? PERILAKU_KUNCI.find((p) => p.id === currentValue)
            : null;
          const outOfProfil =
            chosenPk &&
            selectedProfilIds.length > 0 &&
            !selectedProfilIds.includes(chosenPk.profilId);

          return (
            <div key={key} className="space-y-3 py-5 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <label htmlFor={`select-${key}`} className="text-sm font-semibold text-ink">
                  {label} {required && <span className="text-danger">*</span>}
                </label>
                {currentValue && (
                  <button
                    type="button"
                    onClick={() => handleSelect(key, '')}
                    className="text-xs font-medium text-faint hover:text-danger-strong"
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              <select
                id={`select-${key}`}
                value={currentValue ?? ''}
                onChange={(e) => handleSelect(key, e.target.value)}
                className="field"
              >
                <option value="">— Pilih Perilaku Kunci —</option>
                {visibleProfilGroups.map((profil) => (
                  <optgroup key={profil.id} label={`Profil ${profil.id}: ${profil.nama}`}>
                    {PERILAKU_KUNCI.filter((pk) => pk.profilId === profil.id).map((pk) => {
                      const usedElsewhere =
                        selectedPkIds.includes(pk.id) && currentValue !== pk.id;
                      const rec = recMap.get(pk.id);
                      const mScore = selectedKarakterIds.length > 0 ? matrixScoreMap.get(pk.id) : undefined;
                      const matrixTag = mScore
                        ? ` [L:${mScore.directCount} P:${mScore.supportCount}]`
                        : '';
                      return (
                        <option key={pk.id} value={pk.id} disabled={usedElsewhere}>
                          {`PK #${pk.id}${matrixTag}${rec ? ` [Saran AI #${rec.rank} · ${rec.score}%]` : ''} — ${pk.deskripsi}`}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
                {/* Keep currently selected out-of-filter value visible if user switches filter */}
                {outOfProfil && chosenPk && (
                  <optgroup label={`Di luar Profil Langkah 1 (Profil ${chosenPk.profilId})`}>
                    <option value={chosenPk.id}>
                      {`PK #${chosenPk.id} — ${chosenPk.deskripsi}`}
                    </option>
                  </optgroup>
                )}
              </select>

              {chosenPk && (
                <div className="border-t border-line-soft pt-2.5 text-xs">
                  <p className="text-muted">
                    <span className="font-semibold text-brand">
                      Profil {chosenPk.profilId}:
                    </span>{' '}
                    {profilMap.get(chosenPk.profilId)}
                  </p>
                  {outOfProfil && (
                    <p className="mt-1.5 flex items-center gap-1.5 font-medium text-warning-deep">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />
                      Perhatian: PK ini berasal dari Profil {chosenPk.profilId}, sedangkan Langkah 1
                      memilih Profil {selectedProfilIds.join(', ')}.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Indikator Perilaku Teramati (180 PK T2 — Matriks T1<->T2) */}
      {selectedPkIds.length > 0 && selectedKarakterIds.length > 0 && (
        <div className="rounded-xl border border-line bg-surface-muted p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Indikator Perilaku Teramati (180 PK T2 — Matriks T1↔T2)
              </h3>
              <p className="text-xs text-muted">
                Tanda-tanda perilaku terukur yang bertautan Langsung (L) atau Penunjang (P) dengan
                Karakter Kristus di Langkah 2.
              </p>
            </div>
            <span className="font-mono text-xs text-faint">
              {t2Indicators.length} indikator terkait
            </span>
          </div>
          {t2Indicators.length === 0 ? (
            <p className="mt-3 text-xs text-warning-deep">
              Belum ada tautan L atau P antara PK terpilih dan Karakter Kristus di Langkah 2 (status
              matriks: T / Tidak Langsung).
            </p>
          ) : (
            <ul className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
              {t2Indicators.map((item) => (
                <li
                  key={`${item.pkT1Id}-${item.t2.id}`}
                  className="rounded-lg border border-line bg-white p-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-nano font-bold ${
                        item.tipe === 'L'
                          ? 'bg-success-soft text-success-deep'
                          : 'bg-brand-soft text-brand'
                      }`}
                    >
                      {item.tipe === 'L' ? 'L · Langsung' : 'P · Penunjang'}
                    </span>
                    <span className="font-mono text-[11px] text-faint">
                      PK #{item.pkT1Id} → T2 #{item.t2.id}
                    </span>
                    <span className="text-brand font-medium">· {item.karakterNama}</span>
                  </div>
                  <p className="mt-1 text-body">{item.t2.deskripsi}</p>
                  {item.t2.potensiIrisan && (
                    <p className="mt-0.5 text-[11px] text-faint">
                      Potensi irisan: {item.t2.potensiIrisan}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
