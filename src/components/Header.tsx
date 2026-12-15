import React, { useState } from 'react';
import { Download, Plus, Share2, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';

interface HeaderProps {
  activeView: 'dashboard' | 'form';
  onGoDashboard: () => void;
  onCreateNew: () => void;
  onOpenDockerGuide: () => void;
  onShareLink?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeView,
  onGoDashboard,
  onCreateNew,
  onOpenDockerGuide,
  onShareLink,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 md:gap-8 lg:px-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={onGoDashboard}
            className="flex min-w-0 shrink-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 sm:gap-2.5"
          >
            <svg
              aria-hidden="true"
              className="h-8 w-8 shrink-0"
              viewBox="0 0 64 64"
              fill="none"
            >
              <rect width="64" height="64" rx="12" fill="#1E3A8A" />
              <rect
                x="6"
                y="6"
                width="52"
                height="52"
                rx="8"
                stroke="#F59E0B"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <path d="M32 14V50" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <path d="M20 27H44" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
              <circle cx="32" cy="27" r="3.5" fill="#F59E0B" />
            </svg>
            <span className="font-display text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap sm:text-lg">
              Form Modul-Bina GPIB
            </span>
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={onGoDashboard}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-900 ${
                activeView === 'dashboard'
                  ? 'text-blue-900 underline decoration-blue-900 decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              Daftar Form
            </button>
            <button
              type="button"
              onClick={onOpenDockerGuide}
              className="whitespace-nowrap shrink-0 py-1 transition-colors hover:text-blue-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-900"
            >
              Supabase Docker
            </button>
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={() => (isInstallable ? void install() : setShowIOSGuide(true))}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 text-blue-900 transition-colors hover:text-blue-950 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-900"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Pasang PWA
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex shrink-0 items-center">
            {activeView === 'form' && onShareLink ? (
              <button
                type="button"
                onClick={onShareLink}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Share2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="sm:hidden">Bagikan</span>
                <span className="hidden sm:inline">Bagikan Tautan</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900 whitespace-nowrap shrink-0 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
                <span className="sm:hidden">Buat Baru</span>
                <span className="hidden sm:inline">Buat Form Baru</span>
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <h3 id="ios-install-title" className="font-display text-lg font-semibold text-slate-900">
                Pasang di iPhone / iPad
              </h3>
              <button
                type="button"
                aria-label="Tutup panduan instalasi iOS"
                onClick={() => setShowIOSGuide(false)}
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              1. Ketuk tombol <strong>Share</strong> pada bilah Safari.
              <br />
              2. Gulir ke bawah dan pilih <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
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
      className="fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-950 shadow-sm"
    >
      <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
      {!isOnline
        ? 'Mode Offline — Perubahan disimpan lokal dan akan disinkronkan saat online.'
        : 'Menyinkronkan perubahan lokal ke server...'}
    </div>
  );
};
