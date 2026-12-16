import React from 'react';
import { KEMAMPUAN_UTAMA, PROFIL_PEMIMPIN } from '../../data/master-data.ts';
import { deriveSelectedProfilIds, getSelectedKuIds } from '../../lib/form-logic.ts';
import type { AiRecommendationItem, WorkshopForm } from '../../types/form.ts';

interface Langkah1FormProps {
  form: WorkshopForm;
  recommendations: AiRecommendationItem[];
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
}

const SLOTS: Array<{ key: 'kuId1' | 'kuId2' | 'kuId3'; label: string; required: boolean }> = [
  { key: 'kuId1', label: 'Pilihan 1 — Kemampuan Utama Primer', required: true },
  { key: 'kuId2', label: 'Pilihan 2 — Kemampuan Utama Pendukung (Opsional)', required: false },
  { key: 'kuId3', label: 'Pilihan 3 — Kemampuan Utama Tambahan (Opsional)', required: false },
];

export const Langkah1Form: React.FC<Langkah1FormProps> = ({
  form,
  recommendations,
  onChange,
}) => {
  const selectedIds = getSelectedKuIds(form.step1);
  const derivedProfils = deriveSelectedProfilIds(form.step1);
  const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));
  const recMap = new Map(recommendations.map((r) => [r.id, r]));

  const handleSelect = (slotKey: 'kuId1' | 'kuId2' | 'kuId3', rawVal: string) => {
    const parsed = rawVal ? Number(rawVal) : null;
    onChange((prev) => ({
      ...prev,
      step1: {
        ...prev.step1,
        [slotKey]: parsed,
      },
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2.5 border-b border-line pb-4 sm:space-y-3 sm:pb-5">
        <p className="eyebrow">Langkah 1 dari 5 · 7 Profil · 14 Kemampuan Utama</p>
        <h2 className="text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
          Kemampuan Utama (KU)
        </h2>
        <div className="prompt-callout">
          <span className="font-semibold text-brand">Pertanyaan pemandu:</span>{' '}
          <em>Kemampuan pemimpin apa yang paling perlu dibentuk oleh materi ini?</em> Pilih maksimal
          3 KU secara berurutan berdasarkan prioritas relevansi.
        </div>
      </div>

      <div className="divide-y divide-line">
        {SLOTS.map(({ key, label, required }) => {
          const currentValue = form.step1[key];
          const chosenKu = currentValue
            ? KEMAMPUAN_UTAMA.find((k) => k.id === currentValue)
            : null;
          const aiMatch = currentValue ? recMap.get(currentValue) : undefined;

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
                <option value="">— Pilih Kemampuan Utama —</option>
                {PROFIL_PEMIMPIN.map((profil) => (
                  <optgroup key={profil.id} label={`Profil ${profil.id}: ${profil.nama}`}>
                    {KEMAMPUAN_UTAMA.filter((ku) => ku.profilId === profil.id).map((ku) => {
                      const usedElsewhere =
                        selectedIds.includes(ku.id) && currentValue !== ku.id;
                      const rec = recMap.get(ku.id);
                      return (
                        <option key={ku.id} value={ku.id} disabled={usedElsewhere}>
                          {`KU #${ku.id}${rec ? ` [Saran AI #${rec.rank} · ${rec.score}%]` : ''} — ${ku.nama}`}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>

              {chosenKu && (
                <div className="border-t border-line-soft pt-3 text-xs text-muted">
                  <p>
                    <span className="font-semibold text-brand">
                      Profil Pemimpin {chosenKu.profilId}:
                    </span>{' '}
                    {profilMap.get(chosenKu.profilId)}
                  </p>
                  {aiMatch && (
                    <p className="mt-1 text-faint">
                      Skor AI:{' '}
                      <span className="font-mono font-semibold text-ink-soft tabular-nums">
                        {aiMatch.score}%
                      </span>{' '}
                      · {aiMatch.reason}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Derived Profil Summary */}
      <section className="rounded-lg border border-line bg-surface-muted p-5">
        <h3 className="text-xs font-semibold text-body">
          Profil Pemimpin Terkait (Otomatis dari Pilihan Langkah 1)
        </h3>
        {derivedProfils.length === 0 ? (
          <p className="mt-2 text-xs text-faint">
            Pilih minimal 1 Kemampuan Utama di atas untuk melihat Profil Pemimpin terkait. Profil
            ini akan memfilter Perilaku Kunci pada Langkah 3.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-1.5 text-sm text-ink-soft">
            {derivedProfils.map((pid) => (
              <li key={pid} className="flex items-baseline gap-2">
                <span className="font-mono text-xs font-semibold text-brand">
                  Profil {pid}
                </span>
                <span>{profilMap.get(pid)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
