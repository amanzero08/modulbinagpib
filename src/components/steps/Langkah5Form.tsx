import React from 'react';
import { CheckCircle2, Download, FileDown, Send } from 'lucide-react';
import { downloadFormJson } from '../../lib/json-export.ts';
import type { PenulisPeran, TimPenulisChecklist, WorkshopForm } from '../../types/form.ts';

async function runPdfAction(form: WorkshopForm, mode: 'download' | 'preview') {
  try {
    const mod = await import('../../lib/pdf-export.ts');
    if (mode === 'preview') {
      mod.previewFormPdf(form);
    } else {
      mod.downloadFormPdf(form);
    }
  } catch (err) {
    console.error('PDF action failed:', err);
    const msg = err instanceof Error ? err.message : String(err ?? '');
    if (/Failed to fetch dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(msg)) {
      window.location.reload();
      return;
    }
    window.alert('Gagal membuat PDF. Silakan muat ulang halaman dan coba lagi.');
  }
}

interface Langkah5FormProps {
  form: WorkshopForm;
  submitting: boolean;
  onChange: (updater: (prev: WorkshopForm) => WorkshopForm) => void;
  onSubmitForm: () => void;
}

const WRITER_ROLES: Array<{ peran: PenulisPeran; title: string; desc: string }> = [
  {
    peran: 'teologis',
    title: 'Koordinator Teologis',
    desc: 'Menjaga kedalaman biblika, teologi GPIB, dan keselarasan PKUPPG III.',
  },
  {
    peran: 'konteks',
    title: 'Penulis Konteks',
    desc: 'Mengaitkan materi dengan realitas sosial, jemaat, keluarga, dan zaman.',
  },
  {
    peran: 'pembelajaran',
    title: 'Penulis Pembelajaran',
    desc: 'Merancang alur belajar aktif, metode fasilitasi, dan evaluasi TIK.',
  },
];

const CHECKLIST_ITEMS: Array<{ key: keyof TimPenulisChecklist; label: string }> = [
  { key: 'ketigaPeranTerisi', label: 'Ketiga peran Tim Penulis telah terisi lengkap' },
  { key: 'campuranGender', label: 'Komposisi tim memperhatikan campuran gender' },
  { key: 'generasiMuda', label: 'Melibatkan representasi generasi muda' },
  { key: 'lintasJemaat', label: 'Berasal dari lintas jemaat / mupel' },
  { key: 'tenagaIntern', label: 'Mengutamakan tenaga intern GPIB yang kompeten' },
];

export const Langkah5Form: React.FC<Langkah5FormProps> = ({
  form,
  submitting,
  onChange,
  onSubmitForm,
}) => {
  const isSubmitted = form.step5.status === 'submitted';

  const getWriter = (peran: PenulisPeran) =>
    form.step5.timPenulis.find((w) => w.peran === peran) ?? {
      peran,
      nama: '',
      asal: '',
    };

  const handleWriterChange = (
    peran: PenulisPeran,
    field: 'nama' | 'asal',
    value: string
  ) => {
    onChange((prev) => {
      const exists = prev.step5.timPenulis.some((w) => w.peran === peran);
      const nextWriters = exists
        ? prev.step5.timPenulis.map((w) =>
            w.peran === peran ? { ...w, [field]: value } : w
          )
        : [
            ...prev.step5.timPenulis,
            { peran, nama: field === 'nama' ? value : '', asal: field === 'asal' ? value : '' },
          ];
      const allThreeFilled = WRITER_ROLES.every((role) => {
        const entry = nextWriters.find((w) => w.peran === role.peran);
        return Boolean(entry?.nama.trim() && entry?.asal.trim());
      });

      return {
        ...prev,
        step5: {
          ...prev.step5,
          timPenulis: nextWriters,
          checklist: {
            ...prev.step5.checklist,
            ketigaPeranTerisi: allThreeFilled,
          },
        },
      };
    });
  };

  const handleNarasumberChange = (
    field: 'keahlian' | 'nama' | 'asal',
    value: string
  ) => {
    onChange((prev) => ({
      ...prev,
      step5: {
        ...prev.step5,
        narasumber: {
          ...prev.step5.narasumber,
          [field]: value,
        },
      },
    }));
  };

  const handleChecklistToggle = (key: keyof TimPenulisChecklist) => {
    onChange((prev) => ({
      ...prev,
      step5: {
        ...prev.step5,
        checklist: {
          ...prev.step5.checklist,
          [key]: !prev.step5.checklist[key],
        },
      },
    }));
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="border-b border-line pb-4 sm:pb-5">
        <p className="eyebrow">Langkah 5 dari 5 · Usulan & Finalisasi</p>
        <h2 className="mt-1.5 text-[22px] leading-tight font-bold tracking-tight text-ink sm:text-2xl">
          Tim Penulis & Pengajuan Materi
        </h2>
        <p className="mt-1.5 text-sm text-muted">
          Usulkan maksimal 3 orang Tim Penulis (minimal 1 orang) beserta narasumber pendamping
          opsional, lalu finalisasi untuk menghasilkan berkas PDF dan JSON bagi Tim Penulis.
        </p>
      </div>

      {isSubmitted && (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 rounded-lg border border-success-line bg-success-soft p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success-strong" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-success-ink">
                Form Kerja Kelompok Telah Disubmit
              </p>
              <p className="mt-0.5 text-xs text-success-deep">
                {form.step5.submittedAt
                  ? `Diajukan pada ${new Date(form.step5.submittedAt).toLocaleString('id-ID')}. `
                  : ''}
                Dokumen siap diunduh oleh Tim Penulis dan Departemen PPSDI-PPK.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void runPdfAction(form, 'download')}
              className="btn-primary px-3.5 py-2 text-xs"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={() => downloadFormJson(form)}
              className="btn-secondary px-3.5 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Ekspor JSON
            </button>
          </div>
        </div>
      )}

      {/* 3 Peran Tim Penulis */}
      <section aria-labelledby="tim-penulis-heading" className="space-y-4">
        <h3 id="tim-penulis-heading" className="text-base font-semibold text-ink">
          Usulan Tim Penulis (Maksimal 3 Peran)
        </h3>

        <div className="divide-y divide-line">
          {WRITER_ROLES.map((role) => {
            const entry = getWriter(role.peran);
            return (
              <div key={role.peran} className="space-y-3 py-5 first:pt-0 last:pb-0">
                <div>
                  <h4 className="text-sm font-semibold text-ink">{role.title}</h4>
                  <p className="text-xs text-faint">{role.desc}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`writer-nama-${role.peran}`}
                      className="block text-xs font-medium text-body"
                    >
                      {role.title} — Nama Lengkap
                    </label>
                    <input
                      id={`writer-nama-${role.peran}`}
                      type="text"
                      value={entry.nama}
                      onChange={(e) =>
                        handleWriterChange(role.peran, 'nama', e.target.value)
                      }
                      placeholder="Nama calon penulis"
                      className="field mt-1"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`writer-asal-${role.peran}`}
                      className="block text-xs font-medium text-body"
                    >
                      {role.title} — Asal Jemaat / Mupel
                    </label>
                    <input
                      id={`writer-asal-${role.peran}`}
                      type="text"
                      value={entry.asal}
                      onChange={(e) =>
                        handleWriterChange(role.peran, 'asal', e.target.value)
                      }
                      placeholder="Contoh: GPIB Immanuel Jakarta"
                      className="field mt-1"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-line" />

      {/* Narasumber Pendamping (Opsional) */}
      <section aria-labelledby="narasumber-heading" className="space-y-4">
        <div>
          <h3 id="narasumber-heading" className="text-sm font-semibold text-ink">
            Narasumber Pendamping (Opsional)
          </h3>
          <p className="text-xs text-faint">
            Pakar teologi, praktisi pendidikan, atau tokoh lintas bidang yang dapat mendampingi Tim
            Penulis.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="narasumber-keahlian"
              className="block text-xs font-medium text-body"
            >
              Bidang Keahlian
            </label>
            <input
              id="narasumber-keahlian"
              type="text"
              value={form.step5.narasumber.keahlian}
              onChange={(e) => handleNarasumberChange('keahlian', e.target.value)}
              placeholder="Contoh: Teologi Pastoral"
              className="field mt-1"
            />
          </div>
          <div>
            <label
              htmlFor="narasumber-nama"
              className="block text-xs font-medium text-body"
            >
              Nama Narasumber
            </label>
            <input
              id="narasumber-nama"
              type="text"
              value={form.step5.narasumber.nama}
              onChange={(e) => handleNarasumberChange('nama', e.target.value)}
              placeholder="Nama lengkap"
              className="field mt-1"
            />
          </div>
          <div>
            <label
              htmlFor="narasumber-asal"
              className="block text-xs font-medium text-body"
            >
              Asal / Institusi
            </label>
            <input
              id="narasumber-asal"
              type="text"
              value={form.step5.narasumber.asal}
              onChange={(e) => handleNarasumberChange('asal', e.target.value)}
              placeholder="Jemaat / Lembaga"
              className="field mt-1"
            />
          </div>
        </div>
      </section>

      {/* Checklist Komposisi Tim */}
      <section
        aria-labelledby="checklist-heading"
        className="space-y-3 rounded-2xl border border-line/80 bg-surface-muted/60 p-4 sm:rounded-lg sm:p-5"
      >
        <h3 id="checklist-heading" className="text-sm font-semibold text-ink">
          Checklist Keseimbangan Tim Penulis
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CHECKLIST_ITEMS.map((item) => (
            <label
              key={item.key}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-medium text-ink-soft hover:border-line-strong sm:min-h-0 sm:rounded-md"
            >
              <input
                type="checkbox"
                checked={Boolean(form.step5.checklist[item.key])}
                onChange={() => handleChecklistToggle(item.key)}
                className="h-4 w-4 accent-brand"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Final Submit & Export Bar */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-line/80 bg-surface p-4 sm:flex-row sm:items-center sm:rounded-lg sm:p-5">
        <div>
          <p className="text-sm font-semibold text-ink">
            Siap mengajukan materi hasil kerja kelompok?
          </p>
          <p className="mt-0.5 text-xs text-faint">
            Sistem akan memvalidasi Bagian 0 s/d Langkah 5, mengubah status ke Submitted, dan Anda
            dapat langsung mengunduh berkas PDF / JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void runPdfAction(form, 'preview')}
            className="btn-secondary px-3.5 py-2.5 text-sm"
          >
            <FileDown className="h-4 w-4 text-muted" aria-hidden="true" />
            Pratinjau PDF
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onSubmitForm}
            className="btn-primary px-5 py-2.5"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? 'Mengajukan...'
              : isSubmitted
              ? 'Perbarui Pengajuan'
              : 'Ajukan Materi'}
          </button>
        </div>
      </section>
    </div>
  );
};
