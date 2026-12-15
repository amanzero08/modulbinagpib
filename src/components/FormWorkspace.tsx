import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CloudOff,
  Loader2,
  Save,
  Users,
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
import { FormStepper } from './FormStepper.tsx';
import { Bagian0Form } from './steps/Bagian0Form.tsx';
import { Langkah1Form } from './steps/Langkah1Form.tsx';
import { Langkah2Form } from './steps/Langkah2Form.tsx';
import { Langkah3Form } from './steps/Langkah3Form.tsx';
import { Langkah4Form } from './steps/Langkah4Form.tsx';
import { Langkah5Form } from './steps/Langkah5Form.tsx';

interface FormWorkspaceProps {
  initialForm: WorkshopForm;
  clientId: string;
  onSavedForm: (saved: WorkshopForm) => void;
  onNotify: (message: string, variant?: 'success' | 'info' | 'error') => void;
  onBackToDashboard: () => void;
}

const LOCAL_DRAFT_PREFIX = 'gpib-form-draft:';

export const FormWorkspace: React.FC<FormWorkspaceProps> = ({
  initialForm,
  clientId,
  onSavedForm,
  onNotify,
  onBackToDashboard,
}) => {
  const [form, setForm] = useState<WorkshopForm>(initialForm);
  const [currentStep, setCurrentStep] = useState<number>(0);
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
        dirtyRef.current = false;
        setSaveState('saved');
        setLastSavedAt(saved.updatedAt);
        onSavedForm(saved);
        if (!silent) {
          onNotify('Draf form berhasil disimpan.', 'success');
        }
        return saved;
      } catch {
        setSaveState('offline');
        if (!silent) {
          onNotify('Koneksi server terputus. Draf tetap aman tersimpan di browser.', 'error');
        }
        return null;
      }
    },
    [clientId, onNotify, onSavedForm]
  );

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
          kuIds: getSelectedKuIds(form.step1),
          karakterIds: getSelectedKarakterIds(form.step2),
          pkIds: getSelectedPkIds(form.step3),
          step4: {
            sikapSpiritual: form.step4.sikapSpiritual,
            sikapSosial: form.step4.sikapSosial,
            pengetahuan: form.step4.pengetahuan,
            keterampilan: form.step4.keterampilan,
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
          kuIds,
          karakterIds: getSelectedKarakterIds(form.step2),
          pkIds: getSelectedPkIds(form.step3),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json?.error?.message || 'Gagal menyusun TIK dengan AI.');
      }
      handleFormChange((prev) => ({
        ...prev,
        step4: {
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
      onNotify('Form Kerja Kelompok berhasil disubmit dan siap diekspor ke PDF/JSON.', 'success');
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

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col">
      {/* Sub-header metadata bar (unboxed clean typography) */}
      <div className="border-b border-slate-200 bg-slate-50/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 text-xs text-slate-600 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex items-center gap-1 font-medium text-slate-700 hover:text-[#1E3A8A]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Kembali ke Daftar
            </button>
            <span aria-hidden="true" className="text-slate-300">
              /
            </span>
            <span className="font-mono font-semibold text-[#1E3A8A]">
              {form.kode || 'BARU'}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span className="font-medium text-slate-900">
              {form.namaMateri || 'Materi Baru'}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>{form.jalur}</span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span
              className={
                form.step5.status === 'submitted'
                  ? 'font-semibold text-emerald-700'
                  : 'font-medium text-amber-700'
              }
            >
              {form.step5.status === 'submitted' ? 'Submitted' : 'Draft'}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600 tabular-nums">
              <Users className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              {activeUsers} kolaborator aktif
            </span>

            <span className="inline-flex items-center gap-1.5 text-slate-500">
              {saveState === 'saving' && (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E3A8A]" />
                  Menyimpan...
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Tersimpan{' '}
                  {new Date(lastSavedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </>
              )}
              {saveState === 'dirty' && 'Perubahan belum disimpan'}
              {saveState === 'offline' && (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-amber-700" />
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
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-950"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">Ada field wajib yang perlu dilengkapi:</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-red-900">
                  {validationErrors.map((err, i) => (
                    <li key={`${err.field}-${i}`}>{err.message}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Form Area: 65% (8 of 12 cols) */}
          <div className="lg:col-span-8">
            <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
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
            </div>
          </div>

          {/* AI Assistant Panel: 35% (4 of 12 cols) */}
          <div className="lg:col-span-4">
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
          </div>
        </div>
      </main>

      {/* Bottom Sticky Navigation Footer */}
      <footer className="sticky bottom-0 z-20 border-t border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
          <button
            type="button"
            disabled={currentStep === 0}
            onClick={() => void goToStep(currentStep - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3.5 sm:text-sm"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            Sebelumnya
          </button>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => void persistForm(form, false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-3.5 sm:text-sm"
            >
              <Save className="h-3.5 w-3.5 text-slate-600 sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Simpan Draft</span>
              <span className="sm:hidden">Simpan</span>
            </button>

            {currentStep < 5 && form.status !== 'Dihapus' && (
              <button
                type="button"
                onClick={() => void goToStep(currentStep + 1)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1E3A8A] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#172554] whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-4 sm:text-sm"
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
