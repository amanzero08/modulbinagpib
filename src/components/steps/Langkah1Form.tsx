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
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-500">Langkah 1 dari 5 · 14 Kemampuan Utama</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
          Kemampuan Utama (KU)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Pertanyaan pemandu:{' '}
          <em>Kemampuan pemimpin apa yang paling perlu dibentuk oleh materi ini?</em> Pilih maksimal
          3 KU secara berurutan berdasarkan prioritas relevansi.
        </p>
      </div>

      <div className="divide-y divide-slate-200">
        {SLOTS.map(({ key, label, required }) => {
          const currentValue = form.step1[key];
          const chosenKu = currentValue
            ? KEMAMPUAN_UTAMA.find((k) => k.id === currentValue)
            : null;
          const aiMatch = currentValue ? recMap.get(currentValue) : undefined;

          return (
            <div key={key} className="space-y-3 py-5 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor={`select-${key}`} className="text-sm font-semibold text-slate-900">
                  {label} {required && <span className="text-red-600">*</span>}
                </label>
                {currentValue && (
                  <button
                    type="button"
                    onClick={() => handleSelect(key, '')}
                    className="text-xs font-medium text-slate-500 hover:text-red-700"
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              <select
                id={`select-${key}`}
                value={currentValue ?? ''}
                onChange={(e) => handleSelect(key, e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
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
                <div className="border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <p>
                    <span className="font-semibold text-[#1E3A8A]">
                      Profil Pemimpin {chosenKu.profilId}:
                    </span>{' '}
                    {profilMap.get(chosenKu.profilId)}
                  </p>
                  {aiMatch && (
                    <p className="mt-1 text-slate-500">
                      Skor AI:{' '}
                      <span className="font-mono font-semibold text-slate-800 tabular-nums">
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
      <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
        <h3 className="text-xs font-semibold text-slate-700">
          Profil Pemimpin Terkait (Otomatis dari Pilihan Langkah 1)
        </h3>
        {derivedProfils.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">
            Pilih minimal 1 Kemampuan Utama di atas untuk melihat Profil Pemimpin terkait. Profil
            ini akan memfilter Perilaku Kunci pada Langkah 3.
          </p>
        ) : (
          <ul className="mt-2.5 space-y-1.5 text-sm text-slate-800">
            {derivedProfils.map((pid) => (
              <li key={pid} className="flex items-baseline gap-2">
                <span className="font-mono text-xs font-semibold text-[#1E3A8A]">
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
