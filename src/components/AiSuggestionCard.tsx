import React from 'react';
import { AlertTriangle, Check, RefreshCw, Sparkles, X } from 'lucide-react';

export interface SuggestionFieldEntry {
  key: string;
  label: string;
  value: string | string[];
}

interface AiSuggestionCardProps {
  title: string;
  sourceLabel?: string;
  fields: SuggestionFieldEntry[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onApplyAll: () => void;
  onApplyField?: (key: string, value: string | string[]) => void;
  onDismiss: () => void;
}

export const AiSuggestionCard: React.FC<AiSuggestionCardProps> = ({
  title,
  sourceLabel,
  fields,
  loading = false,
  error = null,
  onRetry,
  onApplyAll,
  onApplyField,
  onDismiss,
}) => {
  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2.5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-600" aria-hidden="true" />
          <span className="text-xs font-semibold text-slate-900">{title}</span>
          {sourceLabel && (
            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-slate-600 border border-amber-200">
              {sourceLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup saran"
          className="rounded p-1 text-slate-500 hover:bg-amber-100 hover:text-slate-800"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {loading && (
        <div className="mt-3 space-y-2.5" aria-busy="true">
          <div className="h-4 w-1/3 animate-pulse rounded bg-amber-200/60" />
          <div className="h-14 w-full animate-pulse rounded-lg bg-amber-100/80" />
          <div className="h-14 w-full animate-pulse rounded-lg bg-amber-100/80" />
        </div>
      )}

      {!loading && error && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-white p-3 text-xs text-red-800">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-800 hover:bg-red-100"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              Coba Lagi
            </button>
          )}
        </div>
      )}

      {!loading && !error && fields.length > 0 && (
        <>
          <div className="mt-3 space-y-2.5">
            {fields.map((field) => {
              const display = Array.isArray(field.value)
                ? field.value.join(', ')
                : field.value;
              return (
                <div
                  key={field.key}
                  className="rounded-lg border border-amber-200/80 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-700">
                      {field.label}
                    </span>
                    {onApplyField && (
                      <button
                        type="button"
                        onClick={() => onApplyField(field.key, field.value)}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-[#1E3A8A] hover:border-[#1E3A8A] hover:bg-blue-50"
                      >
                        Terapkan
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-800">{display || '-'}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Tolak
            </button>
            <button
              type="button"
              onClick={onApplyAll}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-900"
            >
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Terapkan Semua
            </button>
          </div>
        </>
      )}
    </div>
  );
};
