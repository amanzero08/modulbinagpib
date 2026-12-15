import React, { useState } from 'react';
import { Download, Plus, Share2, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { COLORS } from '../design/tokens.ts';

interface HeaderProps {
  activeView: 'dashboard' | 'form';
  onGoDashboard: () => void;
  onCreateNew: () => void;
  onShareLink?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onGoDashboard,
  onCreateNew,
  onShareLink,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const showInstall = !isInstalled && (isInstallable || isIOS);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 shadow-xs backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-app items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand lockup */}
          <button
            type="button"
            onClick={onGoDashboard}
            className="group flex min-w-0 shrink-0 items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            <svg
              aria-hidden="true"
              className="h-9 w-9 shrink-0 transition-transform duration-300 group-hover:-rotate-3"
              viewBox="0 0 64 64"
              fill="none"
            >
              <rect width="64" height="64" rx="14" fill={COLORS.brand} />
              <rect
                x="6"
                y="6"
                width="52"
                height="52"
                rx="10"
                stroke={COLORS.accent}
                strokeOpacity="0.5"
                strokeWidth="1.5"
              />
              <path d="M32 14V50" stroke={COLORS.surface} strokeWidth="4" strokeLinecap="round" />
              <path d="M20 27H44" stroke={COLORS.surface} strokeWidth="4" strokeLinecap="round" />
              <circle cx="32" cy="27" r="3.5" fill={COLORS.accent} />
            </svg>
            <span className="min-w-0">
              <span className="block font-display text-lg leading-tight font-semibold tracking-tight text-ink whitespace-nowrap">
                Modul Bina GPIB
              </span>
              <span className="hidden text-nano font-medium tracking-widest text-faint uppercase sm:block">
                Lokakarya Modul–Materi · PKUPPG III
              </span>
            </span>
          </button>

          {/* Zone 2: Quiet secondary actions — no redundant nav; logo & context bar already navigate */}
          {showInstall && (
            <nav
              aria-label="Pintasan aplikasi"
              className="hidden items-center gap-1.5 md:flex"
            >
              <button
                type="button"
                onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted transition-colors duration-200 hover:bg-surface-muted hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Pasang Aplikasi
              </button>
            </nav>
          )}

          {/* Zone 3: 1 Primary Action */}
          <div className="flex shrink-0 items-center">
            {activeView === 'form' && onShareLink ? (
              <button
                type="button"
                onClick={onShareLink}
                className="btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm"
              >
                <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="sm:hidden">Bagikan</span>
                <span className="hidden sm:inline">Bagikan Tautan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNew}
                className="btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                Buat Materi
              </button>
            )}
          </div>
        </div>
      </header>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="ios-install-title" className="font-display text-xl font-semibold text-ink">
                Pasang di iPhone / iPad
              </h3>
              <button
                type="button"
                aria-label="Tutup panduan instalasi iOS"
                onClick={() => setShowIOSGuide(false)}
                className="btn-icon"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              1. Ketuk tombol <strong className="text-ink-soft">Share</strong> pada bilah Safari.
              <br />
              2. Gulir ke bawah dan pilih{' '}
              <strong className="text-ink-soft">Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="btn-primary mt-5 w-full"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ pendingSync?: boolean }> = ({ pendingSync }) => {
  const isOnline = useOnlineStatus();
  if (isOnline && !pendingSync) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl border border-warning-line-strong bg-warning-soft px-4 py-2.5 text-xs font-medium text-warning-ink shadow-md"
    >
      <WifiOff className="h-4 w-4 text-warning-strong" aria-hidden="true" />
      {!isOnline
        ? 'Mode Offline — Perubahan disimpan lokal dan akan disinkronkan saat online.'
        : 'Menyinkronkan perubahan lokal ke server...'}
    </div>
  );
};
