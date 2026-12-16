import React from 'react';
import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { PARAMETER_PEMIMPIN } from '../../data/master-data.ts';
import { MAX_TIK_LENGTH } from '../../lib/form-logic.ts';
import type { Step4Data, WorkshopForm } from '../../types/form.ts';

interface Langkah4FormProps {
  form: WorkshopForm;
  generatingTik: boolean;
  tikError: string | null;
  onGenerateTik: () => void;
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
}

type TikDimensionKey = 'sikapSpiritual' | 'sikapSosial' | 'pengetahuan' | 'keterampilan';

const TIK_FIELDS: Array<{
  key: TikDimensionKey;
  title: string;
  question: string;
  placeholder: string;
}> = [
  {
    key: 'sikapSpiritual',
    title: '1. Sikap Spiritual',
    question: 'Iman dan penghayatan spiritual seperti apa yang menghidupi peserta?',
    placeholder: 'Menghayati panggilan pelayanan sebagai wujud ketaatan kepada kedaulatan Allah...',
  },
  {
    key: 'sikapSosial',
    title: '2. Sikap Sosial',
    question: 'Relasi inklusif dan kepedulian sosial apa yang ditunjukkan peserta?',
    placeholder: 'Melibatkan seluruh warga jemaat secara adil, setara, dan penuh hormat...',
  },
  {
    key: 'pengetahuan',
    title: '3. Pengetahuan',
    question: 'Pemahaman teologis, konsep, dan wawasan apa yang dikuasai peserta?',
    placeholder: 'Memahami dasar teologi, visi PKUPPG III, serta konteks pelayanan gereja...',
  },
  {
    key: 'keterampilan',
    title: '4. Keterampilan',
    question: 'Kemampuan praktis dan terukur apa yang mampu dilakukan peserta?',
    placeholder: 'Menyusun dan melaksanakan program pendampingan serta regenerasi secara nyata...',
  },
];

export const Langkah4Form: React.FC<Langkah4FormProps> = ({
  form,
  generatingTik,
  tikError,
  onGenerateTik,
  onChange,
}) => {
  const hasAnyContent = Boolean(
    form.step4.sikapSpiritual.trim() ||
      form.step4.sikapSosial.trim() ||
      form.step4.pengetahuan.trim() ||
      form.step4.keterampilan.trim()
  );

  const handleFieldChange = (
    key: keyof Omit<Step4Data, 'aiGenerated'>,
    value: string
  ) => {
    onChange((prev) => ({
      ...prev,
      step4: {
        ...prev.step4,
        [key]: value.slice(0, MAX_TIK_LENGTH),
      },
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-4 sm:flex-row sm:items-end sm:pb-5">
        <div>
          <p className="eyebrow">
            Langkah 4 dari 5 · Maksimal {MAX_TIK_LENGTH} karakter per dimensi
          </p>
          <h2 className="mt-1.5 text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
            Dimensi Kompetensi (TIK)
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Rangkum hasil Langkah 1–3 menjadi 4 rumusan Tujuan Instruksional Khusus (TIK).
          </p>
        </div>

        <button
          type="button"
          disabled={generatingTik}
          onClick={onGenerateTik}
          className="btn-primary"
        >
          {generatingTik ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : hasAnyContent ? (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4 text-white/70" aria-hidden="true" />
          )}
          {generatingTik
            ? 'Menyusun TIK...'
            : hasAnyContent
            ? 'Regenerate dengan AI'
            : 'Generate dengan AI'}
        </button>
      </div>

      {tikError && (
        <div
          role="alert"
          className="rounded-md border border-warning-line bg-warning-soft p-4 text-xs text-warning-ink"
        >
          <p className="font-semibold">Gagal menyusun draf TIK dengan AI</p>
          <p className="mt-1">{tikError}</p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-2 text-xs text-faint">
        <span>
          Sumber rumusan saat ini:{' '}
          <strong className="text-ink-soft">
            {form.step4.aiGenerated ? 'AI-generated (dapat disunting)' : 'Manual'}
          </strong>
        </span>
        {form.step4.aiGenerated && (
          <button
            type="button"
            onClick={() =>
              onChange((prev) => ({
                ...prev,
                step4: { ...prev.step4, aiGenerated: false },
              }))
            }
            className="shrink-0 whitespace-nowrap text-xs text-faint underline hover:text-ink-soft"
          >
            Tandai sebagai Manual
          </button>
        )}
      </div>

      <div className="divide-y divide-line">
        {TIK_FIELDS.map((field) => {
          const val = form.step4[field.key] ?? '';
          const count = val.length;
          const nearLimit = count >= MAX_TIK_LENGTH - 40;

          return (
            <div key={field.key} className="space-y-2.5 py-5 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor={`tik-${field.key}`}
                  className="text-sm font-semibold text-ink"
                >
                  {field.title} <span className="text-danger">*</span>
                </label>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    nearLimit ? 'font-semibold text-warning-strong' : 'text-faint'
                  }`}
                >
                  {count}/{MAX_TIK_LENGTH} karakter
                </span>
              </div>
              <p className="text-xs text-faint">{field.question}</p>
              <textarea
                id={`tik-${field.key}`}
                rows={3}
                maxLength={MAX_TIK_LENGTH}
                value={val}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="field leading-relaxed"
              />
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <label
                  htmlFor={`param-${field.key}`}
                  className="w-full text-xs font-medium text-faint sm:w-auto"
                >
                  Parameter Pemimpin Perubahan (opsional):
                </label>
                <select
                  id={`param-${field.key}`}
                  value={form.step4.parameterPerRanah?.[field.key] ?? ''}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      step4: {
                        ...prev.step4,
                        parameterPerRanah: {
                          ...(prev.step4.parameterPerRanah ?? {}),
                          [field.key]: e.target.value,
                        },
                      },
                    }))
                  }
                  className="field mt-1 w-full py-2 text-xs sm:mt-0 sm:w-auto sm:py-1.5"
                >
                  <option value="">— Pilih Parameter (P1–P7) —</option>
                  {PARAMETER_PEMIMPIN.map((p) => (
                    <option key={p.kode} value={p.kode}>
                      {p.kode} — {p.nama}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
