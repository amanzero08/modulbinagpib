import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { Header, OfflineIndicator } from './components/Header.tsx';
import { SEED_FORMS } from './data/master-data.ts';
import { createBlankForm } from './lib/form-logic.ts';
import type { WorkshopForm } from './types/form.ts';

// Route-level code splitting: Dashboard and Workspace load on demand.
const DashboardView = lazy(() =>
  import('./components/DashboardView.tsx').then((m) => ({ default: m.DashboardView }))
);
const FormWorkspace = lazy(() =>
  import('./components/FormWorkspace.tsx').then((m) => ({ default: m.FormWorkspace }))
);

function ViewLoadingFallback() {
  return (
    <div
      className="mx-auto w-full max-w-app px-4 py-8 sm:px-6 lg:px-8"
      aria-busy="true"
      aria-label="Memuat tampilan"
    >
      <div className="card-elevated space-y-4 p-4 sm:p-8">
        <div className="h-3 w-32 animate-pulse rounded bg-skeleton" />
        <div className="h-7 w-72 max-w-full animate-pulse rounded bg-surface-sunken" />
        <div className="h-3 w-full max-w-xl animate-pulse rounded bg-surface-sunken" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
          <div className="h-24 animate-pulse rounded-xl bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}

interface ToastMessage {
  id: number;
  text: string;
  variant: 'success' | 'info' | 'error';
}

const CLIENT_ID_KEY = 'gpib-collab-client-id';
const FORMS_CACHE_KEY = 'gpib-forms-cache-v1';

function getOrCreateClientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const next = `client-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, next);
    return next;
  } catch {
    return `client-${Math.random().toString(36).slice(2, 10)}`;
  }
}

function parseFormIdFromLocation(): string | null {
  const path = window.location.pathname;
  const match = path.match(/^\/form\/([^/]+)/);
  if (match && match[1] && match[1] !== 'baru') {
    return decodeURIComponent(match[1]);
  }
  return null;
}

export default function App() {
  const clientId = useMemo(() => getOrCreateClientId(), []);
  const [forms, setForms] = useState<WorkshopForm[]>([]);
  const [loadingForms, setLoadingForms] = useState(true);
  const [activeFormId, setActiveFormId] = useState<string | null>(() =>
    parseFormIdFromLocation()
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback(
    (text: string, variant: 'success' | 'info' | 'error' = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, text, variant }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Sync browser back/forward history
  useEffect(() => {
    const onPopState = () => {
      setActiveFormId(parseFormIdFromLocation());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((path: string, nextFormId: string | null) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setActiveFormId(nextFormId);
  }, []);

  const loadForms = useCallback(async () => {
    setLoadingForms(true);
    try {
      const formsRes = await fetch('/api/form');
      if (!formsRes.ok) throw new Error('Gagal memuat form');
      const json = await formsRes.json();
      const loaded = (json.data ?? []) as WorkshopForm[];
      setForms(loaded);
      try {
        localStorage.setItem(FORMS_CACHE_KEY, JSON.stringify(loaded));
      } catch {
        // ignore quota errors
      }
      return loaded;
    } catch {
      try {
        const cached = localStorage.getItem(FORMS_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as WorkshopForm[];
          setForms(parsed);
          return parsed;
        }
      } catch {
        // ignore parse errors
      }
      setForms(SEED_FORMS);
      return SEED_FORMS;
    } finally {
      setLoadingForms(false);
    }
  }, []);

  const handleCreateNew = useCallback(async () => {
    try {
      const res = await fetch('/api/form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kode: '',
          namaMateri: '',
          jalur: 'Inti',
          status: 'Perelevansian',
          anggotaTim: [{ nama: '', jemaat: '' }],
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Gagal membuat form baru');
      }
      const created = json.data as WorkshopForm;
      setForms((prev) => [created, ...prev]);
      navigateTo(`/form/${created.id}`, created.id);
      notify('Materi kerja kelompok baru telah dibuat.', 'success');
    } catch {
      const localNew = createBlankForm();
      setForms((prev) => [localNew, ...prev]);
      navigateTo(`/form/${localNew.id}`, localNew.id);
      notify('Mode offline: form baru dibuat secara lokal.', 'info');
    }
  }, [navigateTo, notify]);

  // Initial load + handle /form/baru or ?autostart=1
  useEffect(() => {
    let active = true;
    void loadForms().then((loaded) => {
      if (!active) return;
      const params = new URLSearchParams(window.location.search);
      if (window.location.pathname === '/form/baru') {
        void handleCreateNew();
      } else if (params.get('autostart') === '1' && loaded.length > 0) {
        navigateTo(`/form/${loaded[0].id}`, loaded[0].id);
      }
    });
    return () => {
      active = false;
    };
  }, [handleCreateNew, loadForms, navigateTo]);

  const handleDuplicateForm = useCallback(
    async (source: WorkshopForm) => {
      try {
        const res = await fetch('/api/form', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            kode: source.kode ? `${source.kode}-COPY` : 'COPY',
            namaMateri: `${source.namaMateri || 'Materi'} (Salinan)`,
            jalur: source.jalur,
            status: source.status,
            anggotaTim: source.anggotaTim,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) throw new Error();
        const created = json.data as WorkshopForm;
        // Copy steps 1..4 to duplicated form
        const updatedRes = await fetch(`/api/form/${created.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-client-id': clientId },
          body: JSON.stringify({
            ...created,
            step1: source.step1,
            step2: source.step2,
            step3: source.step3,
            step4: source.step4,
          }),
        });
        const updatedJson = await updatedRes.json();
        const finalCopy = (updatedJson?.data ?? created) as WorkshopForm;
        setForms((prev) => [finalCopy, ...prev]);
        notify(`Form "${source.namaMateri}" berhasil diduplikasi.`, 'success');
      } catch {
        notify('Gagal menduplikasi form.', 'error');
      }
    },
    [clientId, notify]
  );

  const handleDeleteForm = useCallback(
    async (formId: string) => {
      try {
        const res = await fetch(`/api/form/${encodeURIComponent(formId)}`, {
          method: 'DELETE',
        });
        if (!res.ok) throw new Error();
        setForms((prev) => prev.filter((f) => f.id !== formId));
        if (activeFormId === formId) {
          navigateTo('/', null);
        }
        notify('Form berhasil dihapus.', 'info');
      } catch {
        notify('Gagal menghapus form.', 'error');
      }
    },
    [activeFormId, navigateTo, notify]
  );

  const handleSavedForm = useCallback((saved: WorkshopForm) => {
    setForms((prev) => {
      const exists = prev.some((f) => f.id === saved.id);
      if (!exists) return [saved, ...prev];
      return prev.map((f) => (f.id === saved.id ? saved : f));
    });
  }, []);

  const handleShareLink = useCallback(async () => {
    const shareUrl = window.location.href;
    try {
      await navigator.clipboard.writeText(shareUrl);
      notify('Tautan kolaborasi real-time disalin. Bagikan ke anggota kelompok Anda.', 'success');
    } catch {
      notify(`Bagikan tautan: ${shareUrl}`, 'info');
    }
  }, [notify]);

  const activeForm = useMemo(
    () => (activeFormId ? forms.find((f) => f.id === activeFormId) ?? null : null),
    [activeFormId, forms]
  );

  return (
    <div className="min-h-dvh text-ink">
      <div className={activeForm ? 'hidden lg:block' : ''}>
        <Header
          activeView={activeForm ? 'form' : 'dashboard'}
          onGoDashboard={() => navigateTo('/', null)}
          onCreateNew={() => void handleCreateNew()}
          onShareLink={activeForm ? () => void handleShareLink() : undefined}
        />
      </div>

      <Suspense fallback={<ViewLoadingFallback />}>
        {activeForm ? (
          <FormWorkspace
            initialForm={activeForm}
            clientId={clientId}
            onSavedForm={handleSavedForm}
            onNotify={notify}
            onBackToDashboard={() => navigateTo('/', null)}
            onShareLink={() => void handleShareLink()}
          />
        ) : (
          <DashboardView
            forms={forms}
            loading={loadingForms}
            onOpenForm={(id) => navigateTo(`/form/${id}`, id)}
            onCreateNew={() => void handleCreateNew()}
            onDuplicateForm={(f) => void handleDuplicateForm(f)}
            onDeleteForm={(id) => void handleDeleteForm(id)}
          />
        )}
      </Suspense>

      <OfflineIndicator />

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed left-3 right-3 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 flex flex-col gap-2 sm:left-auto sm:right-4 sm:bottom-20 sm:max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs font-medium shadow-lg sm:rounded-xl ${
                toast.variant === 'success'
                  ? 'border-success-line bg-success-soft text-success-ink'
                  : toast.variant === 'error'
                  ? 'border-danger-line bg-danger-soft text-danger-ink'
                  : 'border-line bg-surface text-ink'
              }`}
            >
              {toast.variant === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-strong" />
              ) : toast.variant === 'error' ? (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-strong" />
              ) : (
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              )}
              <span className="flex-1 leading-relaxed">{toast.text}</span>
              <button
                type="button"
                aria-label="Tutup notifikasi"
                onClick={() =>
                  setToasts((prev) => prev.filter((item) => item.id !== toast.id))
                }
                className="text-subtle hover:text-body"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
