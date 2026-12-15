import React, { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { PERILAKU_KUNCI, PROFIL_PEMIMPIN } from '../../data/master-data.ts';
import {
  deriveSelectedProfilIds,
  getFilteredPerilakuKunci,
  getSelectedPkIds,
} from '../../lib/form-logic.ts';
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
  const availablePks = getFilteredPerilakuKunci(form.step1, showAllProfils);
  const selectedPkIds = getSelectedPkIds(form.step3);
  const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));
  const recMap = new Map(recommendations.map((r) => [r.id, r]));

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
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-500">
          Langkah 3 dari 5 · {availablePks.length} dari 49 Perilaku Kunci ditampilkan
        </p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
          Perilaku Kunci (PK)
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Pilih maksimal 3 Perilaku Kunci yang paling nyata dan terukur terlihat setelah peserta
          mengikuti materi bina ini.
        </p>
      </div>

      {/* Contextual Tip Banner */}
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5 text-xs text-slate-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-900">
              Tips: Mulailah dari profil yang kelompok pilih di Langkah 1.
            </p>
            <p className="mt-0.5 text-slate-600">
              {selectedProfilIds.length > 0
                ? `Filter otomatis aktif untuk Profil ${selectedProfilIds.join(', ')} (${availablePks.length} PK tersedia).`
                : 'Belum ada Kemampuan Utama dipilih di Langkah 1, sehingga seluruh 49 PK ditampilkan.'}
            </p>
          </div>
        </div>
        {selectedProfilIds.length > 0 && (
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0">
            <input
              type="checkbox"
              checked={showAllProfils}
              onChange={(e) => setShowAllProfils(e.target.checked)}
              className="h-4 w-4 accent-[#1E3A8A]"
            />
            Tampilkan semua 49 PK
          </label>
        )}
      </div>

      <div className="divide-y divide-slate-200">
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
                <option value="">— Pilih Perilaku Kunci —</option>
                {visibleProfilGroups.map((profil) => (
                  <optgroup key={profil.id} label={`Profil ${profil.id}: ${profil.nama}`}>
                    {PERILAKU_KUNCI.filter((pk) => pk.profilId === profil.id).map((pk) => {
                      const usedElsewhere =
                        selectedPkIds.includes(pk.id) && currentValue !== pk.id;
                      const rec = recMap.get(pk.id);
                      return (
                        <option key={pk.id} value={pk.id} disabled={usedElsewhere}>
                          {`PK #${pk.id}${rec ? ` [Saran AI #${rec.rank} · ${rec.score}%]` : ''} — ${pk.deskripsi}`}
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
                <div className="border-t border-slate-100 pt-2.5 text-xs">
                  <p className="text-slate-600">
                    <span className="font-semibold text-[#1E3A8A]">
                      Profil {chosenPk.profilId}:
                    </span>{' '}
                    {profilMap.get(chosenPk.profilId)}
                  </p>
                  {outOfProfil && (
                    <p className="mt-1.5 flex items-center gap-1.5 font-medium text-amber-800">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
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
    </div>
  );
};
