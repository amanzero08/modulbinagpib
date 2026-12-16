import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronUp,
  CloudOff,
  Loader2,
  Save,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.ts';
import { useRealtimeForm } from '../hooks/useRealtimeForm.ts';
import {
  computeStepStatuses,
  deriveSelectedProfilIds,
  getSelectedKarakterIds,
  getSelectedKuIds,
  getSelectedPkIds,
  runStructuralCrosscheck,
  validateStep,
} from '../lib/form-logic.ts';
import type {
  AiRecommendationItem,
  CrosscheckResult,
  WorkshopForm,
} from '../types/form.ts';
import { AiAssistantPanel } from './AiAssistantPanel.tsx';
import { FormStepper, FORM_STEPS } from './FormStepper.tsx';
import { Bagian0Form } from './steps/Bagian0Form.tsx';

// Steps 1–5 are loaded on demand so the initial workspace chunk stays lean.
const Langkah1Form = lazy(() =>
  import('./steps/Langkah1Form.tsx').then((m) => ({ default: m.Langkah1Form }))
);
const Langkah2Form = lazy(() =>
  import('./steps/Langkah2Form.tsx').then((m) => ({ default: m.Langkah2Form }))
);
const Langkah3Form = lazy(() =>
  import('./steps/Langkah3Form.tsx').then((m) => ({ default: m.Langkah3Form }))
);
const Langkah4Form = lazy(() =>
  import('./steps/Langkah4Form.tsx').then((m) => ({ default: m.Langkah4Form }))
);
const Langkah5Form = lazy(() =>
  import('./steps/Langkah5Form.tsx').then((m) => ({ default: m.Langkah5Form }))
);

function StepLoadingFallback() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Memuat langkah">
      <div className="h-3 w-40 rounded bg-skeleton" />
      <div className="h-7 w-64 max-w-full rounded bg-surface-sunken" />
      <div className="h-16 rounded-xl bg-surface-muted" />
      <div className="h-10 rounded-lg bg-surface-muted" />
      <div className="h-10 rounded-lg bg-surface-muted" />
    </div>
  );
}

interface FormWorkspaceProps {
  initialForm: WorkshopForm;
  clientId: string;
  onSavedForm: (saved: WorkshopForm) => void;
  onNotify: (message: string, variant?: 'success' | 'info' | 'error') => void;
  onBackToDashboard: () => void;
  onShareLink?: () => void;
}

const LOCAL_DRAFT_PREFIX = 'gpib-form-draft:';

export const FormWorkspace: React.FC<FormWorkspaceProps> = ({
  initialForm,
  clientId,
  onSavedForm,
  onNotify,
  onBackToDashboard,
  onShareLink,
}) => {
  const [form, setForm] = useState<WorkshopForm>(initialForm);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [aiSheetOpen, setAiSheetOpen] = useState(false);
  const [stepPickerOpen, setStepPickerOpen] = useState(false);
  const [validationErrors, setValidationErrors] = useState<
    Array<{ field: string; message: string }>
  >([]);
  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving' | 'offline'>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string>(initialForm.updatedAt);
  const [submitting, setSubmitting] = useState(false);

  // AI States
  const [recommendationsByStep, setRecommendationsByStep] = useState<
    Record<number, AiRecommendationItem[]>
  >(() => ({
    1: initialForm.step1.aiScore ?? [],
    2: initialForm.step2.aiScore ?? [],
    3: initialForm.step3.aiScore ?? [],
  }));
  const [loadingRec, setLoadingRec] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  const [aiCrosscheck, setAiCrosscheck] = useState<CrosscheckResult | null>(
    initialForm.lastCrosscheck?.source === 'ai' ? initialForm.lastCrosscheck : null
  );
  const [loadingCrosscheck, setLoadingCrosscheck] = useState(false);
  const [crosscheckError, setCrosscheckError] = useState<string | null>(null);

  const [generatingTik, setGeneratingTik] = useState(false);
  const [tikError, setTikError] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const dirtyRef = useRef(false);
  const changeSeqRef = useRef(0);
  const formRef = useRef(form);
  formRef.current = form;

  // Sync if user opens a different form ID
  useEffect(() => {
    setForm(initialForm);
    setCurrentStep(0);
    setValidationErrors([]);
    setSaveState('saved');
    setLastSavedAt(initialForm.updatedAt);
    setRecommendationsByStep({
      1: initialForm.step1.aiScore ?? [],
      2: initialForm.step2.aiScore ?? [],
      3: initialForm.step3.aiScore ?? [],
    });
    setAiCrosscheck(
      initialForm.lastCrosscheck?.source === 'ai' ? initialForm.lastCrosscheck : null
    );
    dirtyRef.current = false;
  }, [initialForm.id]);

  // Real-time collaboration via WebSocket room
  const { activeUsers } = useRealtimeForm({
    formId: form.id,
    clientId,
    onRemoteUpdate: (remoteForm) => {
      if (!dirtyRef.current) {
        setForm(remoteForm);
        setLastSavedAt(remoteForm.updatedAt);
        onNotify('Form diperbarui secara real-time oleh anggota kelompok lain.', 'info');
      }
    },
  });

  const persistForm = useCallback(
    async (targetForm: WorkshopForm, silent = true): Promise<WorkshopForm | null> => {
      const startSeq = changeSeqRef.current;
      // Always save to localStorage immediately for offline resilience
      try {
        localStorage.setItem(`${LOCAL_DRAFT_PREFIX}${targetForm.id}`, JSON.stringify(targetForm));
      } catch {
        // ignore storage quota errors
      }

      if (!navigator.onLine) {
        setSaveState('offline');
        dirtyRef.current = true;
        if (!silent) {
          onNotify('Sedang offline. Draf disimpan di perangkat dan akan sync saat online.', 'info');
        }
        return targetForm;
      }

      setSaveState('saving');
      try {
        const res = await fetch(`/api/form/${encodeURIComponent(targetForm.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'x-client-id': clientId,
          },
          body: JSON.stringify(targetForm),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json?.error?.message || 'Gagal menyimpan ke server');
        }
        const saved = json.data as WorkshopForm;
        // If the user kept typing while the request was in flight, stay dirty
        // so the next auto-save cycle persists the newer edits too.
        const changedMeanwhile = changeSeqRef.current !== startSeq;
        dirtyRef.current = changedMeanwhile;
        setSaveState(changedMeanwhile ? 'dirty' : 'saved');
        setLastSavedAt(saved.updatedAt);
        onSavedForm(saved);
        if (!silent) {
          onNotify('Draf form berhasil disimpan.', 'success');
        }
        return saved;
      } catch {
        dirtyRef.current = true;
        setSaveState('offline');
        if (!silent) {
          onNotify('Koneksi server terputus. Draf tetap aman tersimpan di browser.', 'error');
        }
        return null;
      }
    },
    [clientId, onNotify, onSavedForm]
  );

  // Lock page scroll & allow Escape to close the mobile AI bottom sheet.
  useEffect(() => {
    if (!aiSheetOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAiSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [aiSheetOpen]);

  // Auto-save every 5 seconds when dirty
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (dirtyRef.current) {
        void persistForm(formRef.current, true);
      }
    }, 5000);
    return () => window.clearInterval(timer);
  }, [persistForm]);

  // Auto-sync queued offline changes when coming back online
  useEffect(() => {
    if (isOnline && dirtyRef.current) {
      void persistForm(formRef.current, true);
    }
  }, [isOnline, persistForm]);

  const handleFormChange = useCallback((updater: (prev: WorkshopForm) => WorkshopForm) => {
    setForm((prev) => {
      const next = updater(prev);
      changeSeqRef.current += 1;
      dirtyRef.current = true;
      setSaveState('dirty');
      setValidationErrors([]);
      return next;
    });
  }, []);

  const stepStatuses = useMemo(() => computeStepStatuses(form), [form]);
  const structuralCrosscheck = useMemo(() => runStructuralCrosscheck(form), [form]);
  const activeCrosscheck = aiCrosscheck ?? structuralCrosscheck;

  const selectedIdsForStep = useMemo(() => {
    if (currentStep === 1) return getSelectedKuIds(form.step1);
    if (currentStep === 2) return getSelectedKarakterIds(form.step2);
    if (currentStep === 3) return getSelectedPkIds(form.step3);
    return [];
  }, [currentStep, form.step1, form.step2, form.step3]);

  const handleFetchRecommendations = useCallback(async () => {
    if (currentStep !== 1 && currentStep !== 2 && currentStep !== 3) return;
    setLoadingRec(true);
    setRecError(null);
    try {
      const extraContext = {
        jenjangSasaran: form.jenjangSasaran?.length ? form.jenjangSasaran : undefined,
        profilPeserta: form.profilPeserta?.trim() || undefined,
        deskripsiSingkat: form.deskripsiSingkat?.trim() || undefined,
        tujuanUmum: form.tujuanUmum?.trim() || undefined,
        konteksKebutuhan: form.konteksKebutuhan?.trim() || undefined,
        hasilDiharapkan: form.hasilDiharapkan?.trim() || undefined,
      };
      const context =
        currentStep === 1
          ? {
              kodeMateri: form.kode,
              namaMateri: form.namaMateri,
              jalur: form.jalur,
              ...extraContext,
            }
          : currentStep === 2
          ? {
              namaMateri: form.namaMateri,
              jalur: form.jalur,
              kuIds: getSelectedKuIds(form.step1),
              ...extraContext,
            }
          : {
              namaMateri: form.namaMateri,
              jalur: form.jalur,
              profilIds: deriveSelectedProfilIds(form.step1),
              kuIds: getSelectedKuIds(form.step1),
              karakterIds: getSelectedKarakterIds(form.step2),
              ...extraContext,
            };

      const res = await fetch('/api/ai/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          step: currentStep,
          formId: form.id,
          context,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Gagal memuat rekomendasi AI.');
      }
      const items = (json.data?.recommendations ?? []) as AiRecommendationItem[];
      setRecommendationsByStep((prev) => ({ ...prev, [currentStep]: items }));
      handleFormChange((prev) => {
        if (currentStep === 1) return { ...prev, step1: { ...prev.step1, aiScore: items } };
        if (currentStep === 2) return { ...prev, step2: { ...prev.step2, aiScore: items } };
        return { ...prev, step3: { ...prev.step3, aiScore: items } };
      });
    } catch (err: any) {
      setRecError(err?.message || 'Layanan AI Gemini tidak merespons.');
    } finally {
      setLoadingRec(false);
    }
  }, [currentStep, form, handleFormChange]);

  const handleApplyRecommendation = useCallback(
    (itemId: number) => {
      handleFormChange((prev) => {
        if (currentStep === 1) {
          const picked = getSelectedKuIds(prev.step1);
          if (picked.includes(itemId)) return prev;
          if (!prev.step1.kuId1) return { ...prev, step1: { ...prev.step1, kuId1: itemId } };
          if (!prev.step1.kuId2) return { ...prev, step1: { ...prev.step1, kuId2: itemId } };
          if (!prev.step1.kuId3) return { ...prev, step1: { ...prev.step1, kuId3: itemId } };
        }
        if (currentStep === 2) {
          const picked = getSelectedKarakterIds(prev.step2);
          if (picked.includes(itemId)) return prev;
          if (!prev.step2.karakterId1)
            return { ...prev, step2: { ...prev.step2, karakterId1: itemId } };
          if (!prev.step2.karakterId2)
            return { ...prev, step2: { ...prev.step2, karakterId2: itemId } };
          if (!prev.step2.karakterId3)
            return { ...prev, step2: { ...prev.step2, karakterId3: itemId } };
        }
        if (currentStep === 3) {
          const picked = getSelectedPkIds(prev.step3);
          if (picked.includes(itemId)) return prev;
          if (!prev.step3.pkId1) return { ...prev, step3: { ...prev.step3, pkId1: itemId } };
          if (!prev.step3.pkId2) return { ...prev, step3: { ...prev.step3, pkId2: itemId } };
          if (!prev.step3.pkId3) return { ...prev, step3: { ...prev.step3, pkId3: itemId } };
        }
        return prev;
      });
    },
    [currentStep, handleFormChange]
  );

  const handleRunAiCrosscheck = useCallback(async () => {
    setLoadingCrosscheck(true);
    setCrosscheckError(null);
    try {
      const res = await fetch('/api/ai/crosscheck', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formId: form.id,
          namaMateri: form.namaMateri,
          jalur: form.jalur,
          deskripsiSingkat: form.deskripsiSingkat?.trim() || undefined,
          tujuanUmum: form.tujuanUmum?.trim() || undefined,
          kuIds: getSelectedKuIds(form.step1),
          karakterIds: getSelectedKarakterIds(form.step2),
          pkIds: getSelectedPkIds(form.step3),
          step4: {
            sikapSpiritual: form.step4.sikapSpiritual,
            sikapSosial: form.step4.sikapSosial,
            pengetahuan: form.step4.pengetahuan,
            keterampilan: form.step4.keterampilan,
            parameterPerRanah: form.step4.parameterPerRanah,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Gagal menjalankan crosscheck AI.');
      }
      const result = json.data as CrosscheckResult;
      setAiCrosscheck(result);
      handleFormChange((prev) => ({ ...prev, lastCrosscheck: result }));
      onNotify(`Crosscheck AI selesai — Skor konsistensi ${result.overallScore}%.`, 'success');
    } catch (err: any) {
      setCrosscheckError(err?.message || 'Crosscheck AI gagal dijalankan.');
    } finally {
      setLoadingCrosscheck(false);
    }
  }, [form, handleFormChange, onNotify]);

  const handleGenerateTik = useCallback(async () => {
    const kuIds = getSelectedKuIds(form.step1);
    if (kuIds.length === 0) {
      setTikError('Pilih minimal 1 Kemampuan Utama di Langkah 1 sebelum menggunakan Generate AI.');
      return;
    }
    setGeneratingTik(true);
    setTikError(null);
    try {
      const res = await fetch('/api/ai/generate-tik', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formId: form.id,
          namaMateri: form.namaMateri,
          jalur: form.jalur,
          jenjangSasaran: form.jenjangSasaran?.length ? form.jenjangSasaran : undefined,
          deskripsiSingkat: form.deskripsiSingkat?.trim() || undefined,
          tujuanUmum: form.tujuanUmum?.trim() || undefined,
          kuIds,
          karakterIds: getSelectedKarakterIds(form.step2),
          pkIds: getSelectedPkIds(form.step3),
          parameterPerRanah: form.step4.parameterPerRanah,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Gagal menyusun TIK dengan AI.');
      }
      handleFormChange((prev) => ({
        ...prev,
        step4: {
          ...prev.step4,
          sikapSpiritual: json.data.sikapSpiritual ?? '',
          sikapSosial: json.data.sikapSosial ?? '',
          pengetahuan: json.data.pengetahuan ?? '',
          keterampilan: json.data.keterampilan ?? '',
          aiGenerated: true,
        },
      }));
      onNotify('Draf 4 dimensi TIK berhasil disusun oleh AI. Silakan tinjau atau sunting.', 'success');
    } catch (err: any) {
      setTikError(err?.message || 'Gagal memanggil Gemini AI.');
    } finally {
      setGeneratingTik(false);
    }
  }, [form, handleFormChange, onNotify]);

  const goToStep = useCallback(
    async (targetStep: number) => {
      if (targetStep === currentStep) return;
      if (form.status === 'Dihapus' && targetStep > 0) return;

      // Validate current step only when advancing forward
      if (targetStep > currentStep) {
        const result = validateStep(currentStep, form);
        if (!result.valid) {
          setValidationErrors(result.errors);
          return;
        }
      }

      setValidationErrors([]);
      setRecError(null);
      await persistForm(form, true);
      setCurrentStep(targetStep);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [currentStep, form, persistForm]
  );

  const handleArchiveDeleted = useCallback(async () => {
    const check = validateStep(0, form);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }
    const finalized: WorkshopForm = {
      ...form,
      step5: {
        ...form.step5,
        status: 'submitted',
        submittedAt: new Date().toISOString(),
      },
    };
    setForm(finalized);
    await persistForm(finalized, true);
    onNotify('Usulan penghapusan materi telah disimpan dan difinalisasi.', 'success');
  }, [form, onNotify, persistForm]);

  const handleSubmitForm = useCallback(async () => {
    // Validate all steps 0..5
    for (let s = 0; s <= 5; s++) {
      const check = validateStep(s, form);
      if (!check.valid) {
        setCurrentStep(s);
        setValidationErrors(check.errors);
        onNotify(`Lengkapi terlebih dahulu field wajib pada ${s === 0 ? 'Bagian 0' : `Langkah ${s}`}.`, 'error');
        return;
      }
    }

    setSubmitting(true);
    try {
      const finalized: WorkshopForm = {
        ...form,
        lastCrosscheck: activeCrosscheck,
        step5: {
          ...form.step5,
          status: 'submitted',
          submittedAt: new Date().toISOString(),
        },
      };
      setForm(finalized);
      await persistForm(finalized, true);
      onNotify('Materi berhasil diajukan dan siap diekspor ke PDF/JSON.', 'success');
    } finally {
      setSubmitting(false);
    }
  }, [activeCrosscheck, form, onNotify, persistForm]);

  // Keyboard shortcuts (Ctrl+S, Ctrl+Enter, Alt+ArrowLeft, Alt+ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void persistForm(formRef.current, false);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (currentStep < 5 && formRef.current.status !== 'Dihapus') {
          void goToStep(currentStep + 1);
        }
      } else if (e.altKey && e.key === 'ArrowLeft' && currentStep > 0) {
        e.preventDefault();
        void goToStep(currentStep - 1);
      } else if (
        e.altKey &&
        e.key === 'ArrowRight' &&
        currentStep < 5 &&
        formRef.current.status !== 'Dihapus'
      ) {
        e.preventDefault();
        void goToStep(currentStep + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStep, goToStep, persistForm]);

  const savedTimeLabel = new Date(lastSavedAt).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const renderAiAssistant = () => (
    <AiAssistantPanel
      currentStep={currentStep}
      recommendations={recommendationsByStep[currentStep] ?? []}
      loadingRecommendations={loadingRec}
      recommendationError={recError}
      selectedIdsForStep={selectedIdsForStep}
      onFetchRecommendations={() => void handleFetchRecommendations()}
      onApplyRecommendation={handleApplyRecommendation}
      crosscheck={activeCrosscheck}
      loadingCrosscheck={loadingCrosscheck}
      crosscheckError={crosscheckError}
      onRunAiCrosscheck={() => void handleRunAiCrosscheck()}
      hasEnrichedContext={Boolean(
        form.deskripsiSingkat?.trim() || form.tujuanUmum?.trim()
      )}
    />
  );

  return (
    <div className="app-shell flex flex-col">
      {/* Mobile-native iOS navigation bar (replaces global header on mobile form view) */}
      <div className="safe-top sticky top-0 z-30 border-b border-line/80 bg-surface/90 backdrop-blur-xl lg:hidden">
        <div className="flex h-13 items-center gap-1.5 px-2">
          <button
            type="button"
            onClick={onBackToDashboard}
            aria-label="Kembali ke daftar materi"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink transition-colors active:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-brand"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1 pr-1">
            <div className="flex items-center gap-1.5">
              <span className="shrink-0 rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-brand">
                {form.kode || 'BARU'}
              </span>
              <p className="truncate font-display text-[15px] leading-tight font-semibold text-ink">
                {form.namaMateri || 'Materi Baru'}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => setAiSheetOpen(true)}
              aria-label="Buka Asisten AI dan Crosscheck"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-brand-line bg-brand-soft px-2.5 text-xs font-semibold text-brand transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-brand"
            >
              <Sparkles className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>AI</span>
            </button>

            {onShareLink && (
              <button
                type="button"
                onClick={onShareLink}
                aria-label="Bagikan tautan kolaborasi"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors active:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-brand"
              >
                <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="flex h-6 items-center justify-between gap-2 px-4 pb-1 text-[11px] text-faint">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className={`badge py-0 text-[10px] ${
                form.step5.status === 'submitted' ? 'badge-success' : 'badge-warning'
              }`}
            >
              {form.step5.status === 'submitted' ? 'Submitted' : 'Draft'}
            </span>
            <span className="truncate font-medium text-muted">{form.jalur}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 tabular-nums">
            <span className="inline-flex items-center gap-1 font-medium">
              {saveState === 'saving' && (
                <>
                  <Loader2 className="h-3 w-3 animate-spin text-brand" aria-hidden="true" />
                  Menyimpan...
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <Check className="h-3 w-3 text-success-strong" aria-hidden="true" />
                  {savedTimeLabel}
                </>
              )}
              {saveState === 'dirty' && (
                <>
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warning" />
                  Belum disimpan
                </>
              )}
              {saveState === 'offline' && (
                <>
                  <CloudOff className="h-3 w-3 text-warning-strong" aria-hidden="true" />
                  Offline
                </>
              )}
            </span>
            <span aria-hidden="true" className="text-line-strong">·</span>
            <span className="inline-flex items-center gap-1">
              <Users className="h-3 w-3 text-subtle" aria-hidden="true" />
              {activeUsers}
            </span>
          </div>
        </div>

        <div className="h-0.5 w-full bg-surface-sunken" aria-hidden="true">
          <div
            className="h-full bg-brand transition-[width] duration-300 ease-out"
            style={{ width: `${Math.round(((currentStep + 1) / FORM_STEPS.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Context bar: form identity, status, collaboration & save state */}
      <div className="hidden border-b border-line bg-surface/70 lg:block">
        <div className="mx-auto flex max-w-app flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 text-xs text-muted sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="group -ml-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-muted transition-colors duration-200 hover:bg-surface-muted hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5"
                aria-hidden="true"
              />
              Kembali ke Daftar
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-line" />
            <span className="rounded-md bg-brand-soft px-1.5 py-0.5 font-mono text-nano font-semibold tracking-wide text-brand">
              {form.kode || 'BARU'}
            </span>
            <span className="font-display text-base leading-tight font-medium text-ink">
              {form.namaMateri || 'Materi Baru'}
            </span>
            <span className="badge badge-neutral">{form.jalur}</span>
            <span
              className={`badge ${
                form.step5.status === 'submitted' ? 'badge-success' : 'badge-warning'
              }`}
            >
              {form.step5.status === 'submitted' ? 'Submitted' : 'Draft'}
            </span>
          </div>

          <div className="flex items-center gap-3 text-nano sm:gap-4">
            <span className="inline-flex items-center gap-1.5 text-muted tabular-nums">
              <Users className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />
              {activeUsers} kolaborator aktif
            </span>

            <span aria-hidden="true" className="h-3.5 w-px bg-line" />

            <span className="inline-flex items-center gap-1.5 font-medium text-faint">
              {saveState === 'saving' && (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" />
                  Menyimpan...
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <Check className="h-3.5 w-3.5 text-success-strong" />
                  Tersimpan{' '}
                  {new Date(lastSavedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </>
              )}
              {saveState === 'dirty' && (
                <>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-warning"
                  />
                  Perubahan belum disimpan
                </>
              )}
              {saveState === 'offline' && (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-warning-strong" />
                  Tersimpan lokal (Offline)
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Horizontal Stepper */}
      <FormStepper
        currentStep={currentStep}
        stepStatuses={stepStatuses}
        isDeletedMaterial={form.status === 'Dihapus'}
        onSelectStep={(idx) => void goToStep(idx)}
      />

      {/* Main 65 / 35 Desktop Grid */}
      <main className="mx-auto w-full max-w-app flex-1 px-4 py-4 pb-6 sm:px-6 sm:py-8 lg:px-8">
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-danger-line bg-danger-soft p-4 text-sm text-danger-ink shadow-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-strong" aria-hidden="true" />
              <div>
                <p className="font-semibold">Ada field wajib yang perlu dilengkapi:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-danger-ink">
                  {validationErrors.map((err, i) => (
                    <li key={`${err.field}-${i}`}>{err.message}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
          {/* Form Area: 65% (8 of 12 cols) */}
          <div className="lg:col-span-8">
            <div className="card-elevated p-5 sm:p-8">
              <Suspense fallback={<StepLoadingFallback />}>
                {currentStep === 0 && (
                  <Bagian0Form
                    form={form}
                    onChange={handleFormChange}
                    onArchiveDeleted={handleArchiveDeleted}
                  />
                )}
                {currentStep === 1 && (
                  <Langkah1Form
                    form={form}
                    recommendations={recommendationsByStep[1] ?? []}
                    onChange={handleFormChange}
                  />
                )}
                {currentStep === 2 && (
                  <Langkah2Form
                    form={form}
                    recommendations={recommendationsByStep[2] ?? []}
                    onChange={handleFormChange}
                  />
                )}
                {currentStep === 3 && (
                  <Langkah3Form
                    form={form}
                    recommendations={recommendationsByStep[3] ?? []}
                    onChange={handleFormChange}
                  />
                )}
                {currentStep === 4 && (
                  <Langkah4Form
                    form={form}
                    generatingTik={generatingTik}
                    tikError={tikError}
                    onGenerateTik={() => void handleGenerateTik()}
                    onChange={handleFormChange}
                  />
                )}
                {currentStep === 5 && (
                  <Langkah5Form
                    form={form}
                    submitting={submitting}
                    onChange={handleFormChange}
                    onSubmitForm={() => void handleSubmitForm()}
                  />
                )}
              </Suspense>
            </div>
          </div>

          {/* AI Assistant Panel: 35% (4 of 12 cols) */}
          <div className="hidden lg:col-span-4 lg:block">
            {renderAiAssistant()}
          </div>
        </div>
      </main>

      {/* Mobile AI Bottom Sheet (triggered from top navbar AI pill) */}
      {aiSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Asisten AI dan Crosscheck"
          onClick={() => setAiSheetOpen(false)}
          className="fixed inset-0 z-50 flex items-end bg-overlay backdrop-blur-sm lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-surface-muted px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-strong" aria-hidden="true" />
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-micro font-semibold tracking-wider text-faint uppercase">
                  Panel Pendamping
                </p>
                <h2 className="font-display text-xl font-semibold text-ink">
                  Asisten AI &amp; Crosscheck
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAiSheetOpen(false)}
                aria-label="Tutup panel AI"
                className="btn-icon h-10 w-10 rounded-full bg-surface"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderAiAssistant()}
          </div>
        </div>
      )}

      {/* Step Picker — Mobile Bottom Sheet */}
      {stepPickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pilih tahapan pengisian"
          onClick={() => setStepPickerOpen(false)}
          className="fixed inset-0 z-50 flex items-end bg-overlay backdrop-blur-sm lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[80dvh] w-full overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-4 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-strong" aria-hidden="true" />
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-micro font-semibold tracking-wider text-faint uppercase">
                  Navigasi Cepat
                </p>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Pilih Tahapan Form
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStepPickerOpen(false)}
                aria-label="Tutup daftar langkah"
                className="btn-icon h-9 w-9 rounded-full bg-surface-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="space-y-1.5">
              {FORM_STEPS.map((step) => {
                const isCurrent = currentStep === step.index;
                const isCompleted = stepStatuses[step.index] === 'completed';
                const disabled = form.status === 'Dihapus' && step.index > 0;
                return (
                  <li key={step.index}>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setStepPickerOpen(false);
                        void goToStep(step.index);
                      }}
                      className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 ${
                        isCurrent
                          ? 'border-brand-line bg-brand-soft/80 text-brand-deep'
                          : isCompleted
                          ? 'border-line/70 bg-surface-muted/50 text-ink'
                          : 'border-line/60 bg-surface text-body'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          isCurrent
                            ? 'bg-brand text-surface'
                            : isCompleted
                            ? 'bg-success-soft text-success-strong'
                            : 'bg-surface-sunken text-faint'
                        }`}
                      >
                        {isCompleted && !isCurrent ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          step.index
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-semibold tracking-wider text-faint uppercase">
                          {step.shortLabel}
                        </span>
                        <span className="block truncate text-sm font-semibold text-ink">
                          {step.title}
                        </span>
                      </span>
                      {isCurrent && (
                        <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-surface">
                          Aktif
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}

      {/* Bottom Sticky Navigation Footer */}
      <footer className="sticky bottom-0 z-20 border-t border-line/80 bg-surface/90 backdrop-blur-xl">
        <div className="pb-safe-bar relative mx-auto grid max-w-app grid-cols-[auto_1fr_auto] items-center gap-2 px-3 pt-2.5 sm:grid-cols-[1fr_auto_1fr] sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          <button
            type="button"
            disabled={currentStep === 0}
            aria-label="Langkah sebelumnya"
            onClick={() => void goToStep(currentStep - 1)}
            className="btn-secondary justify-self-start px-3 text-xs active:scale-[0.97] sm:px-4 sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </button>

          <div className="relative justify-self-center">
            {stepPickerOpen && (
              <>
                <div
                  className="fixed inset-0 z-10 hidden lg:block"
                  onClick={() => setStepPickerOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  aria-label="Pilih tahapan pengisian"
                  className="absolute bottom-full left-1/2 z-20 mb-2 hidden w-72 -translate-x-1/2 rounded-2xl border border-line bg-surface p-2 shadow-xl lg:block"
                >
                  <p className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-faint uppercase">
                    Lompat ke Tahapan
                  </p>
                  <div className="mt-1 space-y-1">
                    {FORM_STEPS.map((step) => {
                      const isCurrent = currentStep === step.index;
                      const isCompleted = stepStatuses[step.index] === 'completed';
                      const disabled = form.status === 'Dihapus' && step.index > 0;
                      return (
                        <button
                          key={step.index}
                          type="button"
                          role="menuitem"
                          disabled={disabled}
                          onClick={() => {
                            setStepPickerOpen(false);
                            void goToStep(step.index);
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                            isCurrent
                              ? 'bg-brand-soft font-semibold text-brand-deep'
                              : 'text-body hover:bg-surface-muted'
                          }`}
                        >
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-bold ${
                              isCurrent
                                ? 'bg-brand text-surface'
                                : isCompleted
                                ? 'bg-success-soft text-success-strong'
                                : 'bg-surface-sunken text-faint'
                            }`}
                          >
                            {isCompleted && !isCurrent ? (
                              <Check className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              step.index
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[10px] font-semibold text-faint uppercase">
                              {step.shortLabel}
                            </span>
                            <span className="block truncate text-xs font-medium text-ink">
                              {step.title}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            <button
              type="button"
              aria-expanded={stepPickerOpen}
              aria-label="Pilih tahapan pengisian form"
              onClick={() => setStepPickerOpen((open) => !open)}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-line/80 bg-surface-muted/80 px-2.5 py-1.5 text-center transition-colors hover:border-line-strong hover:bg-surface-muted active:scale-[0.98] lg:border-transparent lg:bg-transparent lg:px-3"
            >
              <span className="text-left lg:text-center">
                <span className="block text-[10px] font-semibold tracking-wider text-faint uppercase lg:text-nano">
                  {FORM_STEPS[currentStep]?.shortLabel ?? `Langkah ${currentStep}`}
                </span>
                <span className="hidden font-display text-sm font-medium text-ink-soft lg:block">
                  {FORM_STEPS[currentStep]?.title}
                </span>
              </span>
              <ChevronUp
                className={`h-3.5 w-3.5 text-faint transition-transform duration-200 ${
                  stepPickerOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          <div className="flex items-center gap-2 justify-self-end sm:gap-2.5">
            <button
              type="button"
              onClick={() => void persistForm(form, false)}
              className="btn-secondary px-3 text-xs active:scale-[0.97] sm:px-4 sm:text-sm"
            >
              <Save className="h-3.5 w-3.5 text-muted sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Simpan Draft</span>
              <span className="sm:hidden">Simpan</span>
            </button>

            {currentStep < 5 && form.status !== 'Dihapus' && (
              <button
                type="button"
                onClick={() => void goToStep(currentStep + 1)}
                className="btn-primary px-3 text-xs active:scale-[0.97] sm:px-4 sm:text-sm"
              >
                Selanjutnya
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};
