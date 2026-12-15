import { jsPDF } from 'jspdf';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PERILAKU_KUNCI,
  PERTANYAAN_POKOK_BY_JALUR,
  PROFIL_PEMIMPIN,
} from '../data/master-data.ts';
import {
  buildExportPayload,
  getSelectedKarakterIds,
  getSelectedKuIds,
  getSelectedPkIds,
  runStructuralCrosscheck,
} from './form-logic.ts';
import { getT2IndicatorsForSelection } from './matrix-scoring.ts';
import type { WorkshopForm } from '../types/form.ts';
import { RGB } from '../design/tokens.ts';

const PERAN_LABELS: Record<string, string> = {
  teologis: 'Koordinator Teologis',
  konteks: 'Penulis Konteks',
  pembelajaran: 'Penulis Pembelajaran',
};

export function downloadFormJson(form: WorkshopForm): void {
  const payload = buildExportPayload(form);
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = `${form.kode || 'form'}-${form.namaMateri || 'materi'}`
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .slice(0, 60);
  a.href = url;
  a.download = `form-${safeName}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function downloadFormPdf(form: WorkshopForm): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(14);
    y += 4;
    doc.setFillColor(...RGB.surfaceSunken);
    doc.rect(margin, y - 5, maxWidth, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...RGB.brand);
    doc.text(title, margin + 3, y + 0.5);
    y += 7;
    doc.setTextColor(...RGB.ink);
  };

  const addWrapped = (label: string, text: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    const labelLines = doc.splitTextToSize(label, maxWidth);
    ensureSpace(labelLines.length * 4.5 + 4);
    doc.text(labelLines, margin, y);
    y += labelLines.length * 4.5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const bodyLines = doc.splitTextToSize(text || '-', maxWidth);
    ensureSpace(bodyLines.length * 4.5 + 4);
    doc.text(bodyLines, margin, y);
    y += bodyLines.length * 4.5 + 2.5;
  };

  // Institutional Header Banner
  doc.setFillColor(...RGB.brand);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setTextColor(...RGB.surface);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('FORM KERJA KELOMPOK — LOKAKARYA MODUL–MATERI BINA GPIB', margin, 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(
    'Departemen PPSDI-PPK · Bidang IV Majelis Sinode GPIB · Berbasis PKUPPG III (2026–2046)',
    margin,
    18
  );
  y = 34;
  doc.setTextColor(...RGB.ink);

  // Bagian 0
  addSectionTitle('BAGIAN 0 · IDENTITAS KELOMPOK & DATA MATERI');
  addWrapped(
    'Identitas Modul',
    `Kode Modul: ${form.kode || '-'}   |   Jalur: ${form.jalur}   |   Status Materi: ${form.status}   |   Status Form: ${
      form.step5.status === 'submitted' ? 'Submitted' : 'Draft'
    }${form.tanggalPengisian ? `   |   Tanggal Pengisian: ${form.tanggalPengisian}` : ''}`
  );
  addWrapped('Nama Materi', form.namaMateri || '-');
  if (form.status === 'Dihapus') {
    addWrapped('Alasan Penghapusan Materi', form.alasanHapus || '-');
  }
  const membersText = form.anggotaTim
    .filter((m) => m.nama.trim() || m.jemaat.trim())
    .map((m, idx) => `${idx + 1}. ${m.nama} (${m.jemaat})`)
    .join('\n');
  addWrapped('Anggota Tim Kerja', membersText || '-');

  addWrapped(
    `Pertanyaan Pokok Jalur (${form.jalur})`,
    PERTANYAAN_POKOK_BY_JALUR[form.jalur] || '-'
  );

  // Deskripsi & Tujuan Materi
  const hasDeskripsiTujuan =
    Boolean(form.deskripsiSingkat?.trim()) ||
    Boolean(form.tujuanUmum?.trim()) ||
    Boolean(form.konteksKebutuhan?.trim()) ||
    Boolean(form.hasilDiharapkan?.trim());
  if (hasDeskripsiTujuan) {
    addSectionTitle('BAGIAN 0 · DESKRIPSI & TUJUAN MATERI');
    if (form.deskripsiSingkat?.trim()) {
      addWrapped('Deskripsi Singkat', form.deskripsiSingkat.trim());
    }
    if (form.tujuanUmum?.trim()) {
      addWrapped('Tujuan Umum', form.tujuanUmum.trim());
    }
    if (form.konteksKebutuhan?.trim()) {
      addWrapped('Konteks Kebutuhan', form.konteksKebutuhan.trim());
    }
    if (form.hasilDiharapkan?.trim()) {
      addWrapped('Hasil Diharapkan', form.hasilDiharapkan.trim());
    }
  }

  // Konteks Sasaran
  const hasKonteksSasaran =
    (form.jenjangSasaran?.length ?? 0) > 0 ||
    Boolean(form.profilPeserta?.trim()) ||
    typeof form.estimasiPeserta === 'number';
  if (hasKonteksSasaran) {
    addSectionTitle('BAGIAN 0 · KONTEKS SASARAN');
    if ((form.jenjangSasaran?.length ?? 0) > 0) {
      addWrapped('Jenjang Sasaran', form.jenjangSasaran!.join(', '));
    }
    if (form.profilPeserta?.trim()) {
      addWrapped('Profil Peserta', form.profilPeserta.trim());
    }
    if (typeof form.estimasiPeserta === 'number') {
      addWrapped('Estimasi Peserta per Sesi', `${form.estimasiPeserta} orang`);
    }
  }

  // Rujukan & Mandat
  const hasRujukanMandat =
    (form.sumberRujukan?.length ?? 0) > 0 ||
    Boolean(form.kodeKatalog2021?.trim()) ||
    Boolean(form.mandat?.trim()) ||
    Boolean(form.gelombang) ||
    Boolean(form.outputGelombang);
  if (hasRujukanMandat) {
    addSectionTitle('BAGIAN 0 · RUJUKAN & MANDAT');
    if ((form.sumberRujukan?.length ?? 0) > 0) {
      addWrapped('Sumber Rujukan', form.sumberRujukan!.join(', '));
    }
    if (form.kodeKatalog2021?.trim()) {
      addWrapped('Kode Katalog 2021', form.kodeKatalog2021.trim());
    }
    if (form.mandat?.trim()) {
      addWrapped('Mandat', form.mandat.trim());
    }
    if (form.gelombang || form.outputGelombang) {
      addWrapped(
        'Gelombang & Output',
        `Gelombang: ${form.gelombang || '-'}   |   Output: ${form.outputGelombang || '-'}`
      );
    }
  }

  // Siklus Bina: Empat Rumah & Lima Area
  const hasSiklusBina =
    (form.rumahTerlibat?.length ?? 0) > 0 ||
    (form.bentukKegiatan?.length ?? 0) > 0 ||
    Boolean(form.durasi?.trim()) ||
    (form.limaArea?.length ?? 0) > 0;
  if (hasSiklusBina) {
    addSectionTitle('BAGIAN 0 · SIKLUS BINA: EMPAT RUMAH & LIMA AREA');
    if ((form.rumahTerlibat?.length ?? 0) > 0) {
      addWrapped('Rumah Terlibat', form.rumahTerlibat!.join(', '));
    }
    if ((form.bentukKegiatan?.length ?? 0) > 0) {
      addWrapped('Bentuk Kegiatan', form.bentukKegiatan!.join(', '));
    }
    if (form.durasi?.trim()) {
      addWrapped('Durasi', form.durasi.trim());
    }
    if ((form.limaArea?.length ?? 0) > 0) {
      addWrapped('Lima Area Pelayanan', form.limaArea!.join(', '));
    }
  }

  if (form.status !== 'Dihapus') {
    const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));

    // Langkah 1
    addSectionTitle('LANGKAH 1 · KEMAMPUAN UTAMA (KU)');
    const kuIds = getSelectedKuIds(form.step1);
    if (kuIds.length === 0) {
      addWrapped('Pilihan KU', 'Belum dipilih.');
    } else {
      kuIds.forEach((id, idx) => {
        const ku = KEMAMPUAN_UTAMA.find((item) => item.id === id);
        if (ku) {
          addWrapped(
            `Pilihan ${idx + 1} · KU #${ku.id} (Profil ${ku.profilId}: ${profilMap.get(ku.profilId) || ''})`,
            ku.nama
          );
        }
      });
    }

    // Langkah 2
    addSectionTitle('LANGKAH 2 · KARAKTER KRISTUS (KOMPETENSI INTI)');
    const karIds = getSelectedKarakterIds(form.step2);
    if (karIds.length === 0) {
      addWrapped('Pilihan Karakter', 'Belum dipilih.');
    } else {
      karIds.forEach((id, idx) => {
        const kar = KARAKTER_KRISTUS.find((item) => item.id === id);
        if (kar) {
          addWrapped(`Pilihan ${idx + 1} · #${kar.id} ${kar.nama}`, kar.definisi);
        }
      });
    }

    // Langkah 3
    addSectionTitle('LANGKAH 3 · PERILAKU KUNCI (PK)');
    const pkIds = getSelectedPkIds(form.step3);
    if (pkIds.length === 0) {
      addWrapped('Pilihan PK', 'Belum dipilih.');
    } else {
      pkIds.forEach((id, idx) => {
        const pk = PERILAKU_KUNCI.find((item) => item.id === id);
        if (pk) {
          addWrapped(
            `Pilihan ${idx + 1} · PK #${pk.id} (Profil ${pk.profilId})`,
            pk.deskripsi
          );
        }
      });
      const t2List = getT2IndicatorsForSelection(pkIds, karIds).slice(0, 12);
      if (t2List.length > 0) {
        addWrapped(
          'Indikator Teramati (PK T2 — Matriks L/P)',
          t2List
            .map((t) => `[${t.tipe}] T2 #${t.t2.id} (${t.karakterNama}): ${t.t2.deskripsi}`)
            .join('\n')
        );
      }
    }

    // Langkah 4
    const ppr = form.step4.parameterPerRanah ?? {};
    addSectionTitle(
      `LANGKAH 4 · DIMENSI KOMPETENSI (TIK) ${form.step4.aiGenerated ? '· Draf AI' : '· Manual'}`
    );
    addWrapped(
      `1. Sikap Spiritual${ppr.sikapSpiritual ? ` (${ppr.sikapSpiritual})` : ''}`,
      form.step4.sikapSpiritual || '-'
    );
    addWrapped(
      `2. Sikap Sosial${ppr.sikapSosial ? ` (${ppr.sikapSosial})` : ''}`,
      form.step4.sikapSosial || '-'
    );
    addWrapped(
      `3. Pengetahuan${ppr.pengetahuan ? ` (${ppr.pengetahuan})` : ''}`,
      form.step4.pengetahuan || '-'
    );
    addWrapped(
      `4. Keterampilan${ppr.keterampilan ? ` (${ppr.keterampilan})` : ''}`,
      form.step4.keterampilan || '-'
    );

    // Langkah 5
    addSectionTitle('LANGKAH 5 · USULAN TIM PENULIS & CHECKLIST');
    const writersText = form.step5.timPenulis
      .filter((w) => w.nama.trim() || w.asal.trim())
      .map((w) => `• ${PERAN_LABELS[w.peran] || w.peran}: ${w.nama} — ${w.asal}`)
      .join('\n');
    addWrapped('Tim Penulis', writersText || '-');
    if (form.step5.narasumber.nama.trim()) {
      addWrapped(
        'Narasumber Pendamping',
        `${form.step5.narasumber.nama} (${form.step5.narasumber.asal}) · Keahlian: ${form.step5.narasumber.keahlian}`
      );
    }

    const cl = form.step5.checklist;
    addWrapped(
      'Checklist Komposisi Tim',
      [
        `[${cl.ketigaPeranTerisi ? 'x' : ' '}] Ketiga peran terisi`,
        `[${cl.campuranGender ? 'x' : ' '}] Campuran gender`,
        `[${cl.generasiMuda ? 'x' : ' '}] Melibatkan generasi muda`,
        `[${cl.lintasJemaat ? 'x' : ' '}] Lintas jemaat/mupel`,
        `[${cl.tenagaIntern ? 'x' : ' '}] Memaksimalkan tenaga intern GPIB`,
      ].join('   ')
    );

    const check = form.lastCrosscheck ?? runStructuralCrosscheck(form);
    addSectionTitle(`RINGKASAN CROSSCHECK KONSISTENSI · SKOR ${check.overallScore}%`);
    check.checks.forEach((c) => {
      addWrapped(`[${c.status.toUpperCase()}] ${c.message}`, c.suggestion || 'Tidak ada catatan perbaikan.');
    });
  }

  // Footer page stamp
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...RGB.faint);
    doc.text(
      `Form ID: ${form.id} · Dicetak ${new Date().toLocaleString('id-ID')} · Halaman ${i} / ${pageCount}`,
      margin,
      pageHeight - 8
    );
  }

  const safeName = `${form.kode || 'form'}-${form.namaMateri || 'materi'}`
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .slice(0, 60);
  doc.save(`form-${safeName}.pdf`);
}
