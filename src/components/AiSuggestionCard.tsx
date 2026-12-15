import React from 'react';
import { AlertTriangle, Check, RefreshCw, X } from 'lucide-react';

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
    <div className="mt-4 rounded-xl border border-brand-line bg-ai-surface p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-ink">{title}</span>
          {sourceLabel && (
            <span className="rounded-full bg-surface px-2 py-0.5 text-nano font-medium text-muted border border-line">
              {sourceLabel}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup saran"
          className="rounded p-1 text-faint hover:bg-skeleton hover:text-ink-soft"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {loading && (
        <div className="mt-3 space-y-2.5" aria-busy="true">
          <div className="h-4 w-1/3 animate-pulse rounded bg-skeleton" />
          <div className="h-14 w-full animate-pulse rounded-md bg-surface-sunken" />
          <div className="h-14 w-full animate-pulse rounded-md bg-surface-sunken" />
        </div>
      )}

      {!loading && error && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md border border-danger-line bg-surface p-3 text-xs text-danger-deep">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1 rounded-md border border-danger-line bg-danger-soft px-2.5 py-1 text-xs font-medium text-danger-deep hover:bg-danger-soft"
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
                  className="rounded-md border border-line bg-surface p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-micro font-semibold text-body">
                      {field.label}
                    </span>
                    {onApplyField && (
                      <button
                        type="button"
                        onClick={() => onApplyField(field.key, field.value)}
                        className="rounded border border-line bg-surface-muted px-2 py-0.5 text-micro font-medium text-brand hover:border-brand hover:bg-surface-muted"
                      >
                        Terapkan
                      </button>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">{display || '-'}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={onDismiss}
              className="btn-secondary px-3 py-1.5 text-xs"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              Tolak
            </button>
            <button
              type="button"
              onClick={onApplyAll}
              className="btn-primary px-3 py-1.5 text-xs"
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
