import React, { useMemo, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { KARAKTER_KRISTUS, KOMPETENSI_FUNDAMENTAL } from '../../data/master-data.ts';
import { getSelectedKarakterIds } from '../../lib/form-logic.ts';
import type { AiRecommendationItem, WorkshopForm } from '../../types/form.ts';

interface Langkah2FormProps {
  form: WorkshopForm;
  recommendations: AiRecommendationItem[];
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
}

const SLOTS: Array<{
  key: 'karakterId1' | 'karakterId2' | 'karakterId3';
  label: string;
  required: boolean;
}> = [
  { key: 'karakterId1', label: 'Pilihan 1 — Karakter Kristus Utama', required: true },
  { key: 'karakterId2', label: 'Pilihan 2 — Karakter Pendukung (Opsional)', required: false },
  { key: 'karakterId3', label: 'Pilihan 3 — Karakter Tambahan (Opsional)', required: false },
];

export const Langkah2Form: React.FC<Langkah2FormProps> = ({
  form,
  recommendations,
  onChange,
}) => {
  const [kamusQuery, setKamusQuery] = useState('');
  const [hoveredKarakterId, setHoveredKarakterId] = useState<number | null>(
    form.step2.karakterId1 ?? 1
  );

  const selectedIds = getSelectedKarakterIds(form.step2);
  const recMap = new Map(recommendations.map((r) => [r.id, r]));

  const filteredKamus = useMemo(() => {
    const q = kamusQuery.trim().toLowerCase();
    if (!q) return KARAKTER_KRISTUS;
    return KARAKTER_KRISTUS.filter(
      (k) =>
        k.nama.toLowerCase().includes(q) ||
        k.definisi.toLowerCase().includes(q) ||
        String(k.id) === q
    );
  }, [kamusQuery]);

  const activePreview =
    KARAKTER_KRISTUS.find((k) => k.id === hoveredKarakterId) ?? KARAKTER_KRISTUS[0];

  const handleSelect = (
    slotKey: 'karakterId1' | 'karakterId2' | 'karakterId3',
    rawVal: string
  ) => {
    const parsed = rawVal ? Number(rawVal) : null;
    if (parsed) setHoveredKarakterId(parsed);
    onChange((prev) => ({
      ...prev,
      step2: {
        ...prev.step2,
        [slotKey]: parsed,
      },
    }));
  };

  const assignToNextSlot = (karakterId: number) => {
    if (selectedIds.includes(karakterId)) return;
    onChange((prev) => {
      if (!prev.step2.karakterId1) return { ...prev, step2: { ...prev.step2, karakterId1: karakterId } };
      if (!prev.step2.karakterId2) return { ...prev, step2: { ...prev.step2, karakterId2: karakterId } };
      if (!prev.step2.karakterId3) return { ...prev, step2: { ...prev.step2, karakterId3: karakterId } };
      return prev;
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2.5 border-b border-line pb-4 sm:space-y-3 sm:pb-5">
        <p className="eyebrow">Langkah 2 dari 5 · 9 Fundamental · 35 Karakter Kristus</p>
        <h2 className="text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
          Karakter Kristus (Kompetensi Inti)
        </h2>
        <div className="prompt-callout">
          Pilih maksimal 3 Karakter Kristus yang paling mendukung tumbuhnya Kemampuan Utama dari
          Langkah 1. Arahkan kursor atau pilih item pada Kamus di bawah untuk membaca definisi
          resminya.
        </div>
      </div>

      <div className="divide-y divide-line">
        {SLOTS.map(({ key, label, required }) => {
          const currentValue = form.step2[key];
          const chosen = currentValue
            ? KARAKTER_KRISTUS.find((k) => k.id === currentValue)
            : null;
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
                <option value="">— Pilih Karakter Kristus —</option>
                {KOMPETENSI_FUNDAMENTAL.map((fund) => (
                  <optgroup key={fund.id} label={`${fund.id}. ${fund.nama}`}>
                    {KARAKTER_KRISTUS.filter((k) => k.fundamentalId === fund.id).map((k) => {
                      const usedElsewhere =
                        selectedIds.includes(k.id) && currentValue !== k.id;
                      const rec = recMap.get(k.id);
                      return (
                        <option key={k.id} value={k.id} disabled={usedElsewhere}>
                          {`#${k.id} ${k.nama}${rec ? ` [Saran AI #${rec.rank} · ${rec.score}%]` : ''}`}
                        </option>
                      );
                    })}
                  </optgroup>
                ))}
              </select>

              {chosen && (
                <p className="border-t border-line-soft pt-2.5 text-xs leading-relaxed text-muted">
                  <strong className="text-ink-soft">Definisi:</strong> {chosen.definisi}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Interactive Kamus Karakter Kristus Browser (Hover / Click Preview) */}
      <section
        aria-labelledby="kamus-karakter-heading"
        className="space-y-4 rounded-lg border border-line bg-surface-muted p-4 sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-brand" aria-hidden="true" />
            <h3 id="kamus-karakter-heading" className="text-sm font-semibold text-ink">
              Kamus 35 Karakter Kristus (Hover untuk Definisi)
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Cari dalam kamus 35 Karakter Kristus"
              value={kamusQuery}
              onChange={(e) => setKamusQuery(e.target.value)}
              placeholder="Cari karakter..."
              className="field py-1.5 pl-8 pr-2.5 text-xs"
            />
          </div>
        </div>

        {/* Active Definition Preview */}
        {activePreview && (
          <div className="rounded-md border border-line bg-surface p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-brand">
                #{activePreview.id} · {activePreview.nama}
              </p>
              <button
                type="button"
                disabled={
                  selectedIds.includes(activePreview.id) || selectedIds.length >= 3
                }
                onClick={() => assignToNextSlot(activePreview.id)}
                className="text-xs font-medium text-brand hover:underline disabled:text-subtle disabled:no-underline"
              >
                {selectedIds.includes(activePreview.id)
                  ? 'Sudah dipilih'
                  : selectedIds.length >= 3
                  ? 'Maksimal 3 terisi'
                  : '+ Masukkan ke Pilihan'}
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              {activePreview.definisi}
            </p>
          </div>
        )}

        <div className="grid max-h-64 grid-cols-1 gap-1.5 overflow-y-auto pr-1 min-[400px]:grid-cols-2 sm:max-h-56 sm:grid-cols-3">
          {filteredKamus.map((k) => {
            const isPicked = selectedIds.includes(k.id);
            const isFocused = activePreview?.id === k.id;
            return (
              <button
                key={k.id}
                type="button"
                onMouseEnter={() => setHoveredKarakterId(k.id)}
                onFocus={() => setHoveredKarakterId(k.id)}
                onClick={() => {
                  setHoveredKarakterId(k.id);
                  if (!isPicked && selectedIds.length < 3) {
                    assignToNextSlot(k.id);
                  }
                }}
                className={`rounded-md border px-2.5 py-2 text-left text-xs transition-colors ${
                  isPicked
                    ? 'border-brand bg-brand-deep/5 font-semibold text-brand'
                    : isFocused
                    ? 'border-line-stronger bg-surface text-ink'
                    : 'border-line bg-surface text-body hover:border-line-strong'
                }`}
              >
                <span className="font-mono text-micro text-subtle">{k.id}. </span>
                <span>{k.nama}</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
