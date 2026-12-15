import React, { useState } from 'react';
import { Check, Copy, Database, Terminal, X } from 'lucide-react';

interface DockerSupabaseModalProps {
  open: boolean;
  storageMode: 'supabase' | 'local';
  onClose: () => void;
}

const DOCKER_CMD = `cp .env.example .env
# Isi GEMINI_API_KEY di .env, lalu jalankan:
docker compose up -d --build`;

export const DockerSupabaseModal: React.FC<DockerSupabaseModalProps> = ({
  open,
  storageMode,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DOCKER_CMD);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="docker-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Self-Hosted Infrastructure · PostgreSQL 15 + PostgREST + Realtime
            </p>
            <h2
              id="docker-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-slate-900"
            >
              Supabase di Docker
            </h2>
          </div>
          <button
            type="button"
            aria-label="Tutup panduan Supabase Docker"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm text-slate-700">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center gap-2 font-medium text-slate-900">
              <Database className="h-4 w-4 text-[#1E3A8A]" aria-hidden="true" />
              Mode Penyimpanan Saat Ini:{' '}
              <span className="font-mono text-xs text-[#1E3A8A]">
                {storageMode === 'supabase'
                  ? 'Supabase PostgreSQL (Terhubung)'
                  : 'Local Persistent Store + WebSocket (Siap disambungkan ke Docker Supabase)'}
              </span>
            </div>
            <p className="mt-2 leading-relaxed text-slate-600">
              Repositori ini telah menyertakan stack lengkap{' '}
              <code className="font-mono text-xs text-slate-900">docker-compose.yml</code>,{' '}
              <code className="font-mono text-xs text-slate-900">Dockerfile</code>,{' '}
              <code className="font-mono text-xs text-slate-900">supabase/kong.yml</code>, dan
              migrasi otomatis{' '}
              <code className="font-mono text-xs text-slate-900">
                supabase/init/001_initial.sql
              </code>{' '}
              berisi 7 Profil Pemimpin, 14 KU, 35 Karakter Kristus, serta 49 Perilaku Kunci.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold text-slate-900">
                <Terminal className="h-4 w-4 text-slate-600" aria-hidden="true" />
                Jalankan Stack Lokal dengan Docker Compose
              </h3>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Salin Perintah
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
              {DOCKER_CMD}
            </pre>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900">Layanan & Port Docker</h3>
            <dl className="mt-2 divide-y divide-slate-200 rounded-lg border border-slate-200">
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 text-xs">
                <dt className="col-span-4 font-medium text-slate-900">PWA Form Modul-Bina</dt>
                <dd className="col-span-4 font-mono text-[#1E3A8A]">http://localhost:3000</dd>
                <dd className="col-span-4 text-slate-600">Express + Vite + WebSocket</dd>
              </div>
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 text-xs">
                <dt className="col-span-4 font-medium text-slate-900">Supabase API (Kong)</dt>
                <dd className="col-span-4 font-mono text-[#1E3A8A]">http://localhost:8000</dd>
                <dd className="col-span-4 text-slate-600">PostgREST + Realtime WS</dd>
              </div>
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 text-xs">
                <dt className="col-span-4 font-medium text-slate-900">Supabase Studio</dt>
                <dd className="col-span-4 font-mono text-[#1E3A8A]">http://localhost:3001</dd>
                <dd className="col-span-4 text-slate-600">GUI Tabel & SQL Editor</dd>
              </div>
              <div className="grid grid-cols-12 gap-2 px-4 py-2.5 text-xs">
                <dt className="col-span-4 font-medium text-slate-900">PostgreSQL 15</dt>
                <dd className="col-span-4 font-mono text-[#1E3A8A]">localhost:54322</dd>
                <dd className="col-span-4 text-slate-600">Auto-seed PKUPPG III</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#1E3A8A] px-4 py-2 text-sm font-medium text-white hover:bg-[#172554]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
