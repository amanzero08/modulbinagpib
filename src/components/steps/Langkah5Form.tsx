import React from 'react';
import { CheckCircle2, Download, FileDown, Send } from 'lucide-react';
import { downloadFormJson, downloadFormPdf } from '../../lib/pdf-export.ts';
import type { PenulisPeran, TimPenulisChecklist, WorkshopForm } from '../../types/form.ts';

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
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-4">
        <p className="text-xs font-medium text-slate-500">Langkah 5 dari 5 · Usulan & Finalisasi</p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-slate-900">
          Tim Penulis & Pengajuan Form
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Usulkan maksimal 3 orang Tim Penulis (minimal 1 orang) beserta narasumber pendamping
          opsional, lalu finalisasi untuk menghasilkan berkas PDF dan JSON bagi Tim Penulis.
        </p>
      </div>

      {isSubmitted && (
        <div
          role="status"
          className="flex flex-col justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-950">
                Form Kerja Kelompok Telah Disubmit
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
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
              onClick={() => downloadFormPdf(form)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-900 whitespace-nowrap"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              Unduh PDF
            </button>
            <button
              type="button"
              onClick={() => downloadFormJson(form)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-medium text-emerald-900 hover:bg-emerald-100/50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Ekspor JSON
            </button>
          </div>
        </div>
      )}

      {/* 3 Peran Tim Penulis */}
      <section aria-labelledby="tim-penulis-heading" className="space-y-4">
        <h3 id="tim-penulis-heading" className="text-base font-semibold text-slate-900">
          Usulan Tim Penulis (Maksimal 3 Peran)
        </h3>

        <div className="divide-y divide-slate-200">
          {WRITER_ROLES.map((role) => {
            const entry = getWriter(role.peran);
            return (
              <div key={role.peran} className="space-y-3 py-5 first:pt-0 last:pb-0">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">{role.title}</h4>
                  <p className="text-xs text-slate-500">{role.desc}</p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`writer-nama-${role.peran}`}
                      className="block text-xs font-medium text-slate-700"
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
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`writer-asal-${role.peran}`}
                      className="block text-xs font-medium text-slate-700"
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
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <hr className="border-slate-200" />

      {/* Narasumber Pendamping (Opsional) */}
      <section aria-labelledby="narasumber-heading" className="space-y-4">
        <div>
          <h3 id="narasumber-heading" className="text-sm font-semibold text-slate-900">
            Narasumber Pendamping (Opsional)
          </h3>
          <p className="text-xs text-slate-500">
            Pakar teologi, praktisi pendidikan, atau tokoh lintas bidang yang dapat mendampingi Tim
            Penulis.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="narasumber-keahlian"
              className="block text-xs font-medium text-slate-700"
            >
              Bidang Keahlian
            </label>
            <input
              id="narasumber-keahlian"
              type="text"
              value={form.step5.narasumber.keahlian}
              onChange={(e) => handleNarasumberChange('keahlian', e.target.value)}
              placeholder="Contoh: Teologi Pastoral"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
            />
          </div>
          <div>
            <label
              htmlFor="narasumber-nama"
              className="block text-xs font-medium text-slate-700"
            >
              Nama Narasumber
            </label>
            <input
              id="narasumber-nama"
              type="text"
              value={form.step5.narasumber.nama}
              onChange={(e) => handleNarasumberChange('nama', e.target.value)}
              placeholder="Nama lengkap"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
            />
          </div>
          <div>
            <label
              htmlFor="narasumber-asal"
              className="block text-xs font-medium text-slate-700"
            >
              Asal / Institusi
            </label>
            <input
              id="narasumber-asal"
              type="text"
              value={form.step5.narasumber.asal}
              onChange={(e) => handleNarasumberChange('asal', e.target.value)}
              placeholder="Jemaat / Lembaga"
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1E3A8A] focus:outline-none focus:ring-2 focus:ring-blue-900/15"
            />
          </div>
        </div>
      </section>

      {/* Checklist Komposisi Tim */}
      <section
        aria-labelledby="checklist-heading"
        className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3"
      >
        <h3 id="checklist-heading" className="text-sm font-semibold text-slate-900">
          Checklist Keseimbangan Tim Penulis
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {CHECKLIST_ITEMS.map((item) => (
            <label
              key={item.key}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:border-slate-300"
            >
              <input
                type="checkbox"
                checked={Boolean(form.step5.checklist[item.key])}
                onChange={() => handleChecklistToggle(item.key)}
                className="h-4 w-4 accent-[#1E3A8A]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </section>

      {/* Final Submit & Export Bar */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Siap mengajukan form hasil kerja kelompok?
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Sistem akan memvalidasi Bagian 0 s/d Langkah 5, mengubah status ke Submitted, dan Anda
            dapat langsung mengunduh berkas PDF / JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => downloadFormPdf(form)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileDown className="h-4 w-4 text-slate-600" aria-hidden="true" />
            Pratinjau PDF
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={onSubmitForm}
            className="inline-flex items-center gap-2 rounded-lg bg-[#1E3A8A] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#172554] disabled:opacity-50 whitespace-nowrap"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {submitting
              ? 'Mengajukan...'
              : isSubmitted
              ? 'Perbarui & Submit Ulang'
              : 'Submit Form'}
          </button>
        </div>
      </section>
    </div>
  );
};
