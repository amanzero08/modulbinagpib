import React from 'react';
import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { MAX_TIK_LENGTH } from '../../lib/form-logic.ts';
import type { Step4Data, WorkshopForm } from '../../types/form.ts';

interface Langkah4FormProps {
  form: WorkshopForm;
  generatingTik: boolean;
  tikError: string | null;
  onGenerateTik: () => void;
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
}

const TIK_FIELDS: Array<{
  key: keyof Omit<Step4Data, 'aiGenerated'>;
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
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Langkah 4 dari 5 · Maksimal {MAX_TIK_LENGTH} karakter per dimensi
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
            Dimensi Kompetensi (TIK)
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            Rangkum hasil Langkah 1–3 menjadi 4 rumusan Tujuan Instruksional Khusus (TIK).
          </p>
        </div>

        <button
          type="button"
          disabled={generatingTik}
          onClick={onGenerateTik}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {generatingTik ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : hasAnyContent ? (
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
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
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950"
        >
          <p className="font-semibold">Gagal menyusun draf TIK dengan AI</p>
          <p className="mt-1">{tikError}</p>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          Sumber rumusan saat ini:{' '}
          <strong className="text-slate-800">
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
            className="text-xs text-slate-500 underline hover:text-slate-800"
          >
            Tandai sebagai Manual
          </button>
        )}
      </div>

      <div className="divide-y divide-slate-200">
        {TIK_FIELDS.map((field) => {
          const val = form.step4[field.key] ?? '';
          const count = val.length;
          const nearLimit = count >= MAX_TIK_LENGTH - 40;

          return (
            <div key={field.key} className="space-y-2.5 py-5 first:pt-0 last:pb-0">
              <div className="flex items-baseline justify-between gap-4">
                <label
                  htmlFor={`tik-${field.key}`}
                  className="text-sm font-semibold text-slate-900"
                >
                  {field.title} <span className="text-red-600">*</span>
                </label>
                <span
                  className={`font-mono text-xs tabular-nums ${
                    nearLimit ? 'font-semibold text-amber-700' : 'text-slate-500'
                  }`}
                >
                  {count}/{MAX_TIK_LENGTH} karakter
                </span>
              </div>
              <p className="text-xs text-slate-500">{field.question}</p>
              <textarea
                id={`tik-${field.key}`}
                rows={3}
                maxLength={MAX_TIK_LENGTH}
                value={val}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
