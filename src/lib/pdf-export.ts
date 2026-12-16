import { jsPDF } from 'jspdf';
import {
  KARAKTER_KRISTUS,
  KEMAMPUAN_UTAMA,
  PERILAKU_KUNCI,
  PERTANYAAN_POKOK_BY_JALUR,
  PROFIL_PEMIMPIN,
} from '../data/master-data.ts';
import {
  getSelectedKarakterIds,
  getSelectedKuIds,
  getSelectedPkIds,
  runStructuralCrosscheck,
} from './form-logic.ts';
import { getT2IndicatorsForSelection } from './matrix-scoring.ts';
import type { WorkshopForm } from '../types/form.ts';
import { RGB } from '../design/tokens.ts';

const PT_TO_MM = 0.352778;

type PdfColor = readonly [number, number, number];

type FontName = 'helvetica' | 'times' | 'courier';
type FontStyle = 'normal' | 'bold' | 'italic' | 'bolditalic';
type TextAlign = 'left' | 'center' | 'right';
type PillTone = 'brand' | 'navy' | 'accent' | 'neutral' | 'success' | 'warning' | 'danger';

interface TextBlockOptions {
  font?: FontName;
  style?: FontStyle;
  size?: number;
  color?: PdfColor;
  lineHeight?: number;
  align?: TextAlign;
}

const PILL_TONES: Record<PillTone, { fill: PdfColor; text: PdfColor; stroke?: PdfColor }> = {
  brand: { fill: RGB.brandSoft, text: RGB.brand },
  navy: { fill: RGB.brand, text: RGB.surface },
  accent: { fill: RGB.accentSoft, text: RGB.warningStrong },
  neutral: { fill: RGB.surfaceMuted, text: RGB.muted, stroke: RGB.line },
  success: { fill: RGB.successSoft, text: RGB.successStrong },
  warning: { fill: RGB.warningSoft, text: RGB.warningStrong },
  danger: { fill: RGB.dangerSoft, text: RGB.dangerStrong },
};

const WRITER_ROLE_ORDER: Array<{ peran: string; title: string }> = [
  { peran: 'teologis', title: 'Koordinator Teologis' },
  { peran: 'konteks', title: 'Penulis Konteks' },
  { peran: 'pembelajaran', title: 'Penulis Pembelajaran' },
];

function formatDateId(value?: string): string {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function generateFormPdf(form: WorkshopForm): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const left = margin;
  const right = pageWidth - margin;
  const contentWidth = right - left;
  const contentTop = 20;
  const contentBottom = pageHeight - 21;
  let y = 0;
  let currentSection = '';

  const applyText = (
    font: FontName,
    style: FontStyle,
    size: number,
    color: PdfColor
  ): void => {
    doc.setFont(font, style);
    doc.setFontSize(size);
    doc.setTextColor(...color);
  };

  const sanitizePdfText = (raw: string): string =>
    String(raw ?? '')
      .replace(/↔/g, '-')
      .replace(/→/g, '->')
      .replace(/←/g, '<-')
      .replace(/[✓✔]/g, '[v]')
      .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026]/g, '');

  const fitText = (text: string, maxWidth: number): string => {
    const clean = sanitizePdfText(text).replace(/\s+/g, ' ').trim();
    if (!clean) return '';
    if (doc.getTextWidth(clean) <= maxWidth) return clean;
    let cut = clean;
    while (cut.length > 1 && doc.getTextWidth(`${cut}...`) > maxWidth) {
      cut = cut.slice(0, -1);
    }
    return `${cut.trimEnd()}...`;
  };

  const measureBlock = (
    text: string,
    width: number,
    options: TextBlockOptions = {}
  ): { height: number; lines: string[]; step: number } => {
    const font = options.font ?? 'helvetica';
    const style = options.style ?? 'normal';
    const size = options.size ?? 8.8;
    const lineHeight = options.lineHeight ?? 1.42;
    applyText(font, style, size, options.color ?? RGB.body);
    const lines = doc.splitTextToSize(sanitizePdfText(text) || '-', width) as string[];
    const step = size * PT_TO_MM * lineHeight;
    return { height: lines.length * step, lines, step };
  };

  const drawBlock = (
    text: string,
    x: number,
    top: number,
    width: number,
    options: TextBlockOptions = {}
  ): number => {
    const font = options.font ?? 'helvetica';
    const style = options.style ?? 'normal';
    const size = options.size ?? 8.8;
    const color = options.color ?? RGB.body;
    const align = options.align ?? 'left';
    const lineHeight = options.lineHeight ?? 1.42;
    applyText(font, style, size, color);
    const lines = doc.splitTextToSize(sanitizePdfText(text) || '-', width) as string[];
    const step = size * PT_TO_MM * lineHeight;
    const baseline = top + size * PT_TO_MM * 0.82;
    const textX = align === 'center' ? x + width / 2 : align === 'right' ? x + width : x;
    lines.forEach((line, idx) => {
      doc.text(line, textX, baseline + idx * step, { align });
    });
    return lines.length * step;
  };

  const drawRule = (
    x1: number,
    x2: number,
    ruleY: number,
    color: PdfColor = RGB.line,
    lineWidth = 0.25
  ): void => {
    doc.setDrawColor(...color);
    doc.setLineWidth(lineWidth);
    doc.line(x1, ruleY, x2, ruleY);
  };

  const drawCard = (
    x: number,
    top: number,
    width: number,
    height: number,
    options: {
      fill?: PdfColor;
      stroke?: PdfColor;
      radius?: number;
    } = {}
  ): void => {
    const radius = options.radius ?? 3;
    doc.setFillColor(...(options.fill ?? RGB.surfaceMuted));
    doc.setDrawColor(...(options.stroke ?? RGB.lineSoft));
    doc.setLineWidth(0.25);
    doc.roundedRect(x, top, width, height, radius, radius, 'FD');
  };

  const pillWidth = (text: string, size = 6.8, padX = 2.8): number => {
    applyText('helvetica', 'bold', size, RGB.ink);
    return doc.getTextWidth(text) + padX * 2;
  };

  const drawPill = (
    text: string,
    x: number,
    top: number,
    options: {
      tone?: PillTone;
      size?: number;
      padX?: number;
      height?: number;
      align?: 'left' | 'right';
    } = {}
  ): number => {
    const tone = PILL_TONES[options.tone ?? 'brand'];
    const size = options.size ?? 6.8;
    const padX = options.padX ?? 2.8;
    const height = options.height ?? 5.4;
    const width = pillWidth(text, size, padX);
    const startX = options.align === 'right' ? x - width : x;
    doc.setFillColor(...tone.fill);
    if (tone.stroke) {
      doc.setDrawColor(...tone.stroke);
      doc.setLineWidth(0.25);
      doc.roundedRect(startX, top, width, height, height / 2, height / 2, 'FD');
    } else {
      doc.roundedRect(startX, top, width, height, height / 2, height / 2, 'F');
    }
    applyText('helvetica', 'bold', size, tone.text);
    doc.text(text, startX + width / 2, top + height / 2 + size * PT_TO_MM * 0.34, {
      align: 'center',
    });
    return width;
  };

  const layoutChips = (items: string[], maxWidth: number) => {
    const size = 7.2;
    const padX = 2.8;
    const height = 5.7;
    const gapX = 2;
    const gapY = 2;
    applyText('helvetica', 'normal', size, RGB.ink);
    const rows: Array<Array<{ text: string; x: number; width: number }>> = [];
    let row: Array<{ text: string; x: number; width: number }> = [];
    let cursorX = 0;
    items.forEach((item) => {
      const text = String(item || '').trim();
      if (!text) return;
      const width = Math.max(doc.getTextWidth(text) + padX * 2, 8);
      if (row.length > 0 && cursorX + width > maxWidth) {
        rows.push(row);
        row = [];
        cursorX = 0;
      }
      row.push({ text, x: cursorX, width });
      cursorX += width + gapX;
    });
    if (row.length > 0) rows.push(row);
    const totalHeight = rows.length * height + Math.max(0, rows.length - 1) * gapY;
    return { rows, height: totalHeight, chipHeight: height, gapY, gapX, size, padX };
  };

  const drawChipsLayout = (
    layout: ReturnType<typeof layoutChips>,
    x0: number,
    top: number,
    tone: PillTone = 'brand'
  ): void => {
    const colors = PILL_TONES[tone];
    layout.rows.forEach((row, rowIdx) => {
      const rowTop = top + rowIdx * (layout.chipHeight + layout.gapY);
      row.forEach((chip) => {
        doc.setFillColor(...colors.fill);
        doc.roundedRect(
          x0 + chip.x,
          rowTop,
          chip.width,
          layout.chipHeight,
          layout.chipHeight / 2,
          layout.chipHeight / 2,
          'F'
        );
        applyText('helvetica', 'normal', layout.size, colors.text);
        doc.text(
          chip.text,
          x0 + chip.x + chip.width / 2,
          rowTop + layout.chipHeight / 2 + layout.size * PT_TO_MM * 0.34,
          { align: 'center' }
        );
      });
    });
  };

  const rowColumns = (count: number, gap: number): Array<{ x: number; width: number }> => {
    const width = (contentWidth - gap * (count - 1)) / count;
    return Array.from({ length: count }, (_, idx) => ({
      x: left + idx * (width + gap),
      width,
    }));
  };

  const goToNewPage = (): void => {
    doc.addPage();
    y = contentTop;
    if (currentSection) {
      applyText('helvetica', 'bold', 7, RGB.brand);
      doc.text('MODUL BINA GPIB', left, 11);
      applyText('helvetica', 'normal', 7, RGB.faint);
      const metaLabel = fitText(
        `${form.kode || '—'} · ${form.namaMateri || 'Materi'}`,
        86
      );
      doc.text(metaLabel, left + 29, 11);
      const sectionLabel = fitText(currentSection.toUpperCase(), 66);
      doc.text(sectionLabel, right, 11, { align: 'right' });
      drawRule(left, right, 14, RGB.lineSoft, 0.25);
    }
  };

  const ensureSpace = (needed: number): void => {
    if (y + needed > contentBottom) {
      goToNewPage();
    }
  };

  const sectionHeader = (num: string, kicker: string, title: string): void => {
    currentSection = title;
    const extraTop = y > contentTop ? 7 : 0;
    // Keep the chapter title together with its first content block.
    ensureSpace(58 + extraTop);
    y += extraTop;

    applyText('times', 'bold', 30, RGB.accentLine);
    doc.text(num, right, y + 10.4, { align: 'right' });

    applyText('helvetica', 'bold', 7.4, RGB.accent);
    doc.text(kicker.toUpperCase(), left, y + 3.2);

    const titleLines = doc.splitTextToSize(sanitizePdfText(title), contentWidth - 28) as string[];
    const titleSize = 20;
    const titleStep = titleSize * PT_TO_MM * 1.1;
    applyText('times', 'bold', titleSize, RGB.ink);
    const titleTop = y + 5.4;
    titleLines.forEach((line, idx) => {
      doc.text(line, left, titleTop + titleSize * PT_TO_MM * 0.82 + idx * titleStep);
    });
    const afterTitle = titleTop + titleLines.length * titleStep;

    drawRule(left, right, afterTitle + 1.8, RGB.line, 0.25);
    drawRule(left, left + 18, afterTitle + 1.8, RGB.accent, 1);
    y = afterTitle + 6.8;
  };

  const subsectionHeader = (title: string, meta?: string): void => {
    // Reserve enough room for the heading plus a typical first card.
    ensureSpace(52);
    y += 4;
    doc.setFillColor(...RGB.accent);
    doc.rect(left, y - 0.4, 2.1, 2.1, 'F');
    applyText('times', 'bold', 12.2, RGB.ink);
    doc.text(title, left + 4.5, y + 2.2);
    if (meta) {
      applyText('helvetica', 'bold', 6.3, RGB.faint);
      doc.text(meta.toUpperCase(), right, y + 1.9, { align: 'right' });
    }
    y += 7;
  };

  const drawMasthead = (): void => {
    const heroHeight = 54;
    doc.setFillColor(...RGB.brandDeep);
    doc.rect(0, 0, pageWidth, heroHeight, 'F');
    doc.setFillColor(...RGB.accent);
    doc.rect(0, heroHeight - 1.2, pageWidth, 1.2, 'F');

    // Subtle decorative rings echoing the brand mark
    doc.setDrawColor(...RGB.brand);
    doc.setLineWidth(0.7);
    doc.circle(right - 2, 8, 26, 'S');
    doc.setLineWidth(0.35);
    doc.circle(right - 2, 8, 34, 'S');

    // Brand mark
    const markSize = 11.5;
    const markX = left;
    const markY = 10.5;
    doc.setFillColor(...RGB.brand);
    doc.setDrawColor(...RGB.accent);
    doc.setLineWidth(0.5);
    doc.roundedRect(markX, markY, markSize, markSize, 2.6, 2.6, 'FD');
    doc.setDrawColor(...RGB.surface);
    doc.setLineWidth(0.85);
    doc.line(markX + markSize / 2, markY + 2, markX + markSize / 2, markY + markSize - 2);
    doc.line(markX + 2.2, markY + markSize * 0.45, markX + markSize - 2.2, markY + markSize * 0.45);
    doc.setFillColor(...RGB.accent);
    doc.circle(markX + markSize / 2, markY + markSize * 0.45, 1.15, 'F');

    applyText('helvetica', 'bold', 7.1, RGB.accentSoft);
    doc.text('LOKAKARYA KOLABORATIF · MODUL–MATERI BINA GPIB', markX + markSize + 4, 14.8);
    applyText('helvetica', 'normal', 6.9, RGB.surface);
    doc.text(
      'Departemen PPSDI-PPK · Bidang IV Majelis Sinode GPIB · PKUPPG III (2026–2046)',
      markX + markSize + 4,
      19.6
    );

    applyText('times', 'bold', 28, RGB.surface);
    doc.text('Modul Bina GPIB', left, 35.6);
    applyText('times', 'italic', 10.8, RGB.accentSoft);
    doc.text('Form Kerja Kelompok — Lokakarya Kolaboratif Modul–Materi', left, 43.4);

    // Code card on the right
    const cardW = 31;
    const cardH = 25;
    const cardX = right - cardW;
    const cardY = 12.5;
    doc.setFillColor(...RGB.brand);
    doc.setDrawColor(...RGB.accent);
    doc.setLineWidth(0.55);
    doc.roundedRect(cardX, cardY, cardW, cardH, 3.2, 3.2, 'FD');
    applyText('helvetica', 'bold', 6.2, RGB.accentSoft);
    doc.text('KODE MODUL', cardX + cardW / 2, cardY + 6.2, { align: 'center' });
    const codeText = form.kode || '—';
    let codeSize = 22;
    applyText('times', 'bold', codeSize, RGB.surface);
    while (codeSize > 10 && doc.getTextWidth(codeText) > cardW - 6) {
      codeSize -= 1;
      doc.setFontSize(codeSize);
    }
    doc.text(codeText, cardX + cardW / 2, cardY + 18.4, { align: 'center' });

    y = heroHeight + 9;
  };

  const drawDocumentTitleBlock = (): void => {
    const isSubmitted = form.step5.status === 'submitted';
    const statusText = isSubmitted ? 'SUBMITTED' : 'DRAFT';
    const statusTone: PillTone = isSubmitted ? 'success' : 'warning';
    const statusWidth = pillWidth(statusText, 6.8, 3.1);
    drawPill(statusText, right, y - 1, { tone: statusTone, padX: 3.1, align: 'right' });

    applyText('helvetica', 'bold', 7.2, RGB.accent);
    doc.text('MATERI BINA GPIB', left, y + 1.2);

    const titleText = form.namaMateri || 'Materi Belum Diberi Nama';
    const titleWidth = contentWidth - statusWidth - 8;
    const titleLines = measureBlock(titleText, titleWidth, {
      font: 'times',
      style: 'bold',
      size: 22,
      color: RGB.ink,
      lineHeight: 1.1,
    });
    const titleTop = y + 5.2;
    drawBlock(titleText, left, titleTop, titleWidth, {
      font: 'times',
      style: 'bold',
      size: 22,
      color: RGB.ink,
      lineHeight: 1.1,
    });
    y = titleTop + titleLines.height + 5.5;

    const metaItems: Array<{ label: string; value: string }> = [
      { label: 'Kode Modul', value: form.kode || '—' },
      { label: 'Jalur Materi', value: form.jalur || '—' },
      { label: 'Status Materi', value: form.status || '—' },
      { label: 'Status Form', value: isSubmitted ? 'Submitted' : 'Draft' },
    ];
    if (form.tanggalPengisian) {
      metaItems.push({ label: 'Tanggal Pengisian', value: formatDateId(form.tanggalPengisian) });
    }

    const stripHeight = 17;
    ensureSpace(stripHeight + 4);
    drawCard(left, y, contentWidth, stripHeight, {
      fill: RGB.surfaceMuted,
      stroke: RGB.lineSoft,
      radius: 2.8,
    });
    const cellWidth = contentWidth / metaItems.length;
    metaItems.forEach((item, idx) => {
      const cellX = left + idx * cellWidth;
      if (idx > 0) {
        doc.setDrawColor(...RGB.line);
        doc.setLineWidth(0.25);
        doc.line(cellX, y + 3.4, cellX, y + stripHeight - 3.4);
      }
      applyText('helvetica', 'bold', 6.1, RGB.faint);
      doc.text(item.label.toUpperCase(), cellX + 4, y + 5.6);
      applyText('helvetica', 'bold', 8.7, RGB.inkSoft);
      doc.text(fitText(item.value, cellWidth - 8), cellX + 4, y + 11.8);
    });
    y += stripHeight + 2;
  };

  const drawMemberGrid = (): void => {
    const members = form.anggotaTim.filter((m) => m.nama.trim() || m.jemaat.trim());
    if (members.length === 0) {
      drawFieldGrid([{ label: 'Anggota Tim Kerja', value: 'Belum ada anggota tim yang diisi.' }], 1);
      return;
    }

    const gap = 4;
    for (let i = 0; i < members.length; i += 2) {
      const row = members.slice(i, i + 2);
      const columns = rowColumns(row.length, gap);
      const measured = row.map((member, idx) => {
        const innerW = columns[idx].width - 8;
        const name = measureBlock(member.nama.trim() || '—', innerW, {
          font: 'helvetica',
          style: 'bold',
          size: 9.2,
          color: RGB.ink,
          lineHeight: 1.3,
        });
        const jemaat = member.jemaat.trim()
          ? measureBlock(member.jemaat.trim(), innerW, {
              size: 7.9,
              color: RGB.faint,
              lineHeight: 1.35,
            })
          : null;
        return { name, jemaat };
      });
      const maxBodyHeight = Math.max(
        ...measured.map((m) => m.name.height + (m.jemaat ? 1.4 + m.jemaat.height : 0))
      );
      const cardHeight = 4 + 3.2 + 1.6 + maxBodyHeight + 4;
      ensureSpace(cardHeight + 3);

      row.forEach((member, idx) => {
        const col = columns[idx];
        drawCard(col.x, y, col.width, cardHeight);
        applyText('helvetica', 'bold', 6.2, RGB.accent);
        doc.text(`ANGGOTA ${String(i + idx + 1).padStart(2, '0')}`, col.x + 4, y + 4 + 2);
        const nameTop = y + 4 + 3.2 + 1.6;
        drawBlock(member.nama.trim() || '—', col.x + 4, nameTop, col.width - 8, {
          font: 'helvetica',
          style: 'bold',
          size: 9.2,
          color: RGB.ink,
          lineHeight: 1.3,
        });
        if (member.jemaat.trim()) {
          drawBlock(
            member.jemaat.trim(),
            col.x + 4,
            nameTop + measured[idx].name.height + 1.4,
            col.width - 8,
            { size: 7.9, color: RGB.faint, lineHeight: 1.35 }
          );
        }
      });
      y += cardHeight + (i + 2 < members.length ? gap : 0);
    }
  };

  const drawFieldGrid = (
    fields: Array<{ label: string; value: string }>,
    maxColumns = 2
  ): void => {
    const valid = fields.filter((field) => field.value && field.value.trim());
    if (valid.length === 0) return;
    const gap = 4;
    const columns = Math.max(1, Math.min(maxColumns, valid.length));

    for (let i = 0; i < valid.length; i += columns) {
      const row = valid.slice(i, i + columns);
      const cols = rowColumns(row.length, gap);
      const pad = 4;
      const measured = row.map((field, idx) =>
        measureBlock(field.value.trim() || '—', cols[idx].width - pad * 2, {
          size: 8.7,
          color: RGB.body,
          lineHeight: 1.42,
        })
      );
      const maxBodyHeight = Math.max(...measured.map((m) => m.height));
      const cardHeight = pad + 3.4 + 1.8 + maxBodyHeight + pad;
      ensureSpace(cardHeight + 3);

      row.forEach((field, idx) => {
        const col = cols[idx];
        drawCard(col.x, y, col.width, cardHeight);
        applyText('helvetica', 'bold', 6.4, RGB.accent);
        doc.text(field.label.toUpperCase(), col.x + pad, y + pad + 2.2);
        drawBlock(field.value.trim() || '—', col.x + pad, y + pad + 3.4 + 1.7, col.width - pad * 2, {
          size: 8.7,
          color: RGB.body,
          lineHeight: 1.42,
        });
      });
      y += cardHeight + (i + columns < valid.length ? gap : 0);
    }
  };

  const drawChipCard = (label: string, items: string[]): void => {
    const cleaned = items.map((item) => String(item || '').trim()).filter(Boolean);
    if (cleaned.length === 0) return;
    const pad = 4;
    const layout = layoutChips(cleaned, contentWidth - pad * 2);
    const cardHeight = pad + 3.4 + 1.8 + layout.height + pad;
    ensureSpace(cardHeight + 3);
    drawCard(left, y, contentWidth, cardHeight);
    applyText('helvetica', 'bold', 6.4, RGB.accent);
    doc.text(label.toUpperCase(), left + pad, y + pad + 2.2);
    drawChipsLayout(layout, left + pad, y + pad + 3.4 + 1.8);
    y += cardHeight + 4;
  };

  const drawPullQuote = (label: string, quote: string): void => {
    const innerX = left + 7;
    const innerWidth = contentWidth - 14;
    const quoteSize = 11.2;
    const quoteStep = quoteSize * PT_TO_MM * 1.36;
    applyText('times', 'italic', quoteSize, RGB.inkSoft);
    const lines = doc.splitTextToSize(sanitizePdfText(quote) || '-', innerWidth - 3) as string[];
    const cardHeight = 5 + 3.2 + 2 + lines.length * quoteStep + 5;
    ensureSpace(cardHeight + 4);

    doc.setFillColor(...RGB.accentSoft);
    doc.setDrawColor(...RGB.accentLine);
    doc.setLineWidth(0.25);
    doc.roundedRect(left, y, contentWidth, cardHeight, 3, 3, 'FD');
    doc.setFillColor(...RGB.accent);
    doc.roundedRect(left, y + 3, 1.4, cardHeight - 6, 0.7, 0.7, 'F');

    applyText('helvetica', 'bold', 6.4, RGB.accent);
    doc.text(label.toUpperCase(), innerX, y + 5 + 2);
    applyText('times', 'italic', quoteSize, RGB.inkSoft);
    const baseline = y + 5 + 3.2 + 2 + quoteSize * PT_TO_MM * 0.82;
    lines.forEach((line, idx) => {
      doc.text(line, innerX, baseline + idx * quoteStep);
    });
    y += cardHeight + 5;
  };

  const drawCallout = (
    title: string,
    body: string,
    tone: 'danger' | 'success' | 'brand'
  ): void => {
    const palette: {
      fill: PdfColor;
      stroke: PdfColor;
      accent: PdfColor;
      title: PdfColor;
    } =
      tone === 'danger'
        ? { fill: RGB.dangerSoft, stroke: RGB.dangerLine, accent: RGB.danger, title: RGB.dangerStrong }
        : tone === 'success'
        ? { fill: RGB.successSoft, stroke: RGB.successLine, accent: RGB.success, title: RGB.successStrong }
        : { fill: RGB.brandSoft, stroke: RGB.brandLine, accent: RGB.brand, title: RGB.brand };
    const pad = 5;
    const bodySize = 8.6;
    const bodyStep = bodySize * PT_TO_MM * 1.42;
    applyText('helvetica', 'normal', bodySize, RGB.body);
    const bodyLines = body
      ? (doc.splitTextToSize(sanitizePdfText(body), contentWidth - pad * 2 - 4) as string[])
      : [];
    const cardHeight = pad + 4 + (bodyLines.length ? 1.5 + bodyLines.length * bodyStep : 0) + pad;
    ensureSpace(cardHeight + 4);
    drawCard(left, y, contentWidth, cardHeight, {
      fill: palette.fill,
      stroke: palette.stroke,
      radius: 3,
    });
    doc.setFillColor(...palette.accent);
    doc.roundedRect(left, y + 3, 1.4, cardHeight - 6, 0.7, 0.7, 'F');
    applyText('helvetica', 'bold', 6.8, palette.title);
    doc.text(title.toUpperCase(), left + 5.5 + 3, y + pad + 2.1);
    if (bodyLines.length) {
      drawBlock(body, left + 5.5 + 3, y + pad + 4 + 1.5, contentWidth - pad * 2 - 4 - 2, {
        size: bodySize,
        color: RGB.body,
        lineHeight: 1.42,
      });
    }
    y += cardHeight + 5;
  };

  const drawEntryCard = (
    indexLabel: string,
    tag: string,
    title: string,
    body?: string,
    meta?: string,
    tagTone: PillTone = 'brand'
  ): void => {
    const contentX = left + 18;
    const contentW = contentWidth - 23;
    const tagW = pillWidth(tag, 6.6, 2.9);
    const titleLines = measureBlock(title, contentW, {
      font: 'times',
      style: 'bold',
      size: 11.6,
      color: RGB.ink,
      lineHeight: 1.24,
    });
    const bodyLines = body
      ? measureBlock(body, contentW, { size: 8.6, color: RGB.body, lineHeight: 1.44 })
      : null;
    const height =
      4.5 +
      5.2 +
      2.2 +
      titleLines.height +
      (bodyLines ? 1.8 + bodyLines.height : 0) +
      4.6;
    ensureSpace(height + 4);

    drawCard(left, y, contentWidth, height);
    doc.setFillColor(...RGB.accent);
    doc.roundedRect(left, y + 4, 1.4, height - 8, 0.7, 0.7, 'F');

    applyText('times', 'bold', 21, RGB.accent);
    doc.text(indexLabel, left + 6, y + 11.8);

    drawPill(tag, contentX, y + 4.4, { tone: tagTone, size: 6.6, padX: 2.9, height: 5.1 });
    if (meta) {
      applyText('helvetica', 'normal', 7, RGB.faint);
      doc.text(fitText(meta, contentW - tagW - 3), contentX + contentW, y + 7.8, {
        align: 'right',
      });
    }

    const titleTop = y + 4.4 + 5.1 + 2.1;
    drawBlock(title, contentX, titleTop, contentW, {
      font: 'times',
      style: 'bold',
      size: 11.6,
      color: RGB.ink,
      lineHeight: 1.24,
    });
    if (body) {
      drawBlock(
        body,
        contentX,
        titleTop + titleLines.height + 1.8,
        contentW,
        { size: 8.6, color: RGB.body, lineHeight: 1.44 }
      );
    }
    y += height + 4;
  };

  const drawTikGrid = (
    fields: Array<{ num: string; title: string; value: string; param?: string }>
  ): void => {
    const gap = 4;
    for (let i = 0; i < fields.length; i += 2) {
      const row = fields.slice(i, i + 2);
      const cols = rowColumns(row.length, gap);
      const pad = 4.2;
      const measured = row.map((field, idx) =>
        measureBlock(field.value || '—', cols[idx].width - pad * 2, {
          size: 8.7,
          color: RGB.body,
          lineHeight: 1.45,
        })
      );
      const maxBody = Math.max(...measured.map((m) => m.height));
      const cardHeight = pad + 7.4 + 2 + maxBody + pad;
      ensureSpace(cardHeight + 3);

      row.forEach((field, idx) => {
        const col = cols[idx];
        drawCard(col.x, y, col.width, cardHeight);
        doc.setFillColor(...RGB.brandSoft);
        doc.roundedRect(col.x + pad, y + pad, 6.8, 5.4, 1.6, 1.6, 'F');
        applyText('helvetica', 'bold', 6.4, RGB.brand);
        doc.text(field.num, col.x + pad + 3.4, y + pad + 3.9, { align: 'center' });
        applyText('helvetica', 'bold', 9.2, RGB.ink);
        doc.text(field.title, col.x + pad + 9.2, y + pad + 4.0);
        if (field.param) {
          drawPill(field.param, col.x + col.width - pad, y + pad - 0.2, {
            tone: 'accent',
            size: 6.1,
            padX: 2.3,
            height: 4.9,
            align: 'right',
          });
        }
        drawBlock(field.value || '—', col.x + pad, y + pad + 7.4 + 2, col.width - pad * 2, {
          size: 8.7,
          color: RGB.body,
          lineHeight: 1.45,
        });
      });
      y += cardHeight + (i + 2 < fields.length ? gap : 0);
    }
  };

  const drawWriterCards = (): void => {
    const gap = 3.5;
    const cols = rowColumns(WRITER_ROLE_ORDER.length, gap);
    const pad = 4;
    const measured = WRITER_ROLE_ORDER.map((role, idx) => {
      const entry = form.step5.timPenulis.find((w) => w.peran === role.peran);
      const name = entry?.nama.trim() || '';
      const asal = entry?.asal.trim() || '';
      const innerW = cols[idx].width - pad * 2;
      const nameLines = name
        ? measureBlock(name, innerW, {
            font: 'times',
            style: 'bold',
            size: 10.6,
            color: RGB.ink,
            lineHeight: 1.24,
          })
        : measureBlock('Belum diisi', innerW, {
            font: 'times',
            style: 'italic',
            size: 9.4,
            color: RGB.faint,
            lineHeight: 1.3,
          });
      const asalLines = asal
        ? measureBlock(asal, innerW, { size: 7.8, color: RGB.faint, lineHeight: 1.35 })
        : null;
      return { name, asal, nameLines, asalLines };
    });
    const maxBody = Math.max(
      ...measured.map((m) => m.nameLines.height + (m.asalLines ? 1.4 + m.asalLines.height : 0))
    );
    const cardHeight = pad + 3.2 + 1.8 + maxBody + pad;
    ensureSpace(cardHeight + 3);
    WRITER_ROLE_ORDER.forEach((role, idx) => {
      const col = cols[idx];
      const data = measured[idx];
      drawCard(col.x, y, col.width, cardHeight);
      applyText('helvetica', 'bold', 6.2, RGB.accent);
      doc.text(role.title.toUpperCase(), col.x + pad, y + pad + 2);
      const nameTop = y + pad + 3.2 + 1.8;
      if (data.name) {
        drawBlock(data.name, col.x + pad, nameTop, col.width - pad * 2, {
          font: 'times',
          style: 'bold',
          size: 10.6,
          color: RGB.ink,
          lineHeight: 1.24,
        });
      } else {
        drawBlock('Belum diisi', col.x + pad, nameTop, col.width - pad * 2, {
          font: 'times',
          style: 'italic',
          size: 9.4,
          color: RGB.faint,
          lineHeight: 1.3,
        });
      }
      if (data.asal) {
        drawBlock(data.asal, col.x + pad, nameTop + data.nameLines.height + 1.4, col.width - pad * 2, {
          size: 7.8,
          color: RGB.faint,
          lineHeight: 1.35,
        });
      }
    });
    y += cardHeight + 4;
  };

  const drawChecklistCard = (): void => {
    const cl = form.step5.checklist;
    const items: Array<{ label: string; checked: boolean }> = [
      { label: 'Ketiga peran Tim Penulis telah terisi lengkap', checked: Boolean(cl.ketigaPeranTerisi) },
      { label: 'Komposisi tim memperhatikan campuran gender', checked: Boolean(cl.campuranGender) },
      { label: 'Melibatkan representasi generasi muda', checked: Boolean(cl.generasiMuda) },
      { label: 'Berasal dari lintas jemaat / mupel', checked: Boolean(cl.lintasJemaat) },
      { label: 'Mengutamakan tenaga intern GPIB yang kompeten', checked: Boolean(cl.tenagaIntern) },
    ];
    const gap = 4;
    const pad = 4.5;
    const innerWidth = contentWidth - pad * 2;
    const rowsData: Array<{
      items: typeof items;
      cols: Array<{ x: number; width: number }>;
      totals: number[];
      rowHeight: number;
    }> = [];
    for (let i = 0; i < items.length; i += 2) {
      const row = items.slice(i, i + 2);
      const colWidth = (innerWidth - gap * (row.length - 1)) / row.length;
      const cols = row.map((_, idx) => ({
        x: left + pad + idx * (colWidth + gap),
        width: colWidth,
      }));
      const measured = row.map((item) =>
        measureBlock(item.label, colWidth - 6, {
          size: 8.2,
          color: RGB.inkSoft,
          lineHeight: 1.38,
        })
      );
      const rowHeight = Math.max(5, ...measured.map((m) => m.height)) + 2;
      rowsData.push({ items: row, cols, totals: measured.map((m) => m.height), rowHeight });
    }
    const innerHeight =
      3.2 + 2.2 + rowsData.reduce((acc, row, idx) => acc + row.rowHeight + (idx > 0 ? 2.4 : 0), 0);
    const cardHeight = pad + innerHeight + pad;
    ensureSpace(cardHeight + 4);

    drawCard(left, y, contentWidth, cardHeight);
    applyText('helvetica', 'bold', 6.3, RGB.accent);
    doc.text('CHECKLIST KOMPOSISI TIM', left + pad, y + pad + 2);
    let rowTop = y + pad + 3.2 + 2.2;
    rowsData.forEach((row, rowIdx) => {
      if (rowIdx > 0) rowTop += 2.4;
      row.items.forEach((item, idx) => {
        const col = row.cols[idx];
        const boxSize = 3.3;
        const boxX = col.x;
        const boxY = rowTop + 0.45;
        if (item.checked) {
          doc.setFillColor(...RGB.success);
          doc.roundedRect(boxX, boxY, boxSize, boxSize, 0.7, 0.7, 'F');
          doc.setDrawColor(...RGB.surface);
          doc.setLineWidth(0.45);
          doc.line(boxX + 0.75, boxY + 1.7, boxX + 1.35, boxY + 2.4);
          doc.line(boxX + 1.35, boxY + 2.4, boxX + 2.55, boxY + 0.95);
        } else {
          doc.setFillColor(...RGB.surface);
          doc.setDrawColor(...RGB.lineStrong);
          doc.setLineWidth(0.35);
          doc.roundedRect(boxX, boxY, boxSize, boxSize, 0.7, 0.7, 'FD');
        }
        drawBlock(item.label, col.x + 5.4, rowTop, col.width - 6, {
          size: 8.2,
          color: item.checked ? RGB.ink : RGB.muted,
          lineHeight: 1.38,
        });
      });
      rowTop += row.rowHeight;
    });
    y += cardHeight + 4;
  };

  const drawCrosscheckSection = (): void => {
    const check = form.lastCrosscheck ?? runStructuralCrosscheck(form);
    const score = check.overallScore;
    const passCount = check.checks.filter((c) => c.status === 'pass').length;
    const scoreColor: PdfColor =
      score >= 80 ? RGB.successLine : score >= 60 ? RGB.warningFill : RGB.dangerLine;
    const scoreWord = score >= 80 ? 'KONSISTEN' : score >= 60 ? 'PERLU PENYESUAIAN' : 'PERLU PERBAIKAN';

    // Score stat card
    const rightX = left + 58;
    const rightW = right - rightX - 6;
    const summaryText = `${passCount} dari ${check.checks.length} pemeriksaan sesuai · Target konsistensi minimal 80%.`;
    const summaryMeasure = measureBlock(summaryText, rightW, {
      size: 7.4,
      color: RGB.surface,
      lineHeight: 1.32,
    });
    const summaryTop = y + 15.4;
    const barTop = summaryTop + summaryMeasure.height + 2.4;
    const scoreHeight = Math.max(31, barTop - y + 7);
    ensureSpace(scoreHeight + 4);
    doc.setFillColor(...RGB.brandDeep);
    doc.roundedRect(left, y, contentWidth, scoreHeight, 3.5, 3.5, 'F');
    doc.setFillColor(...RGB.accent);
    doc.roundedRect(left + 6, y + 4, 10, 1.1, 0.55, 0.55, 'F');
    applyText('helvetica', 'bold', 6.4, RGB.accentSoft);
    doc.text('SKOR KESELURUHAN', left + 6, y + 8.8);
    applyText('helvetica', 'bold', 6.2, RGB.accentSoft);
    doc.text(check.source === 'ai' ? 'AUDIT AI GEMINI' : 'VALIDASI STRUKTURAL', right - 6, y + 8.8, {
      align: 'right',
    });
    applyText('times', 'bold', 30, RGB.surface);
    doc.text(`${score}%`, left + 6, y + 24);
    applyText('helvetica', 'bold', 7.2, RGB.accentSoft);
    doc.text(scoreWord, rightX, y + 12.2);
    drawBlock(summaryText, rightX, summaryTop, rightW, {
      size: 7.4,
      color: RGB.surface,
      lineHeight: 1.32,
    });
    const barWidth = rightW;
    doc.setFillColor(...RGB.brand);
    doc.roundedRect(rightX, barTop, barWidth, 2.6, 1.3, 1.3, 'F');
    if (score > 0) {
      doc.setFillColor(...scoreColor);
      doc.roundedRect(rightX, barTop, (barWidth * Math.min(100, score)) / 100, 2.6, 1.3, 1.3, 'F');
    }
    y += scoreHeight + 5;

    // Individual checks
    check.checks.forEach((item) => {
      const tone: PillTone =
        item.status === 'pass' ? 'success' : item.status === 'fail' ? 'danger' : 'warning';
      const statusLabel =
        item.status === 'pass' ? 'SESUAI' : item.status === 'fail' ? 'PERLU PERBAIKAN' : 'PERHATIAN';
      const accentColor: PdfColor =
        item.status === 'pass' ? RGB.success : item.status === 'fail' ? RGB.danger : RGB.warning;
      const contentX = left + 7;
      const contentW = contentWidth - 13;
      const msgLines = measureBlock(item.message, contentW, {
        font: 'helvetica',
        style: 'bold',
        size: 8.6,
        color: RGB.inkSoft,
        lineHeight: 1.38,
      });
      const sugLines = item.suggestion
        ? measureBlock(`Saran: ${item.suggestion}`, contentW, {
            size: 8,
            color: RGB.muted,
            lineHeight: 1.36,
          })
        : null;
      const cardHeight =
        4 + 5 + 1.5 + msgLines.height + (sugLines ? 1.4 + sugLines.height : 0) + 4;
      ensureSpace(cardHeight + 3);

      drawCard(left, y, contentWidth, cardHeight);
      doc.setFillColor(...accentColor);
      doc.roundedRect(left, y + 3, 1.4, cardHeight - 6, 0.7, 0.7, 'F');
      drawPill(statusLabel, contentX, y + 4, { tone, size: 6.1, padX: 2.4, height: 4.8 });
      drawBlock(item.message, contentX, y + 4 + 5 + 1.5, contentW, {
        font: 'helvetica',
        style: 'bold',
        size: 8.6,
        color: RGB.inkSoft,
        lineHeight: 1.38,
      });
      if (item.suggestion) {
        drawBlock(
          `Saran: ${item.suggestion}`,
          contentX,
          y + 4 + 5 + 1.5 + msgLines.height + 1.4,
          contentW,
          { size: 8, color: RGB.muted, lineHeight: 1.36 }
        );
      }
      y += cardHeight + 3;
    });
  };

  // ---------------------------------------------------------------------
  // Document composition
  // ---------------------------------------------------------------------
  drawMasthead();
  drawDocumentTitleBlock();

  // BAGIAN 0 — grouped editorial chapter
  sectionHeader('01', 'Bagian 0 · Identitas Kelompok', 'Identitas Kelompok & Data Materi');
  if (form.status === 'Dihapus') {
    drawCallout(
      'Status Materi: Dihapus',
      form.alasanHapus || 'Materi diusulkan untuk dihapus. Pengisian form berhenti di Bagian 0.',
      'danger'
    );
  }

  subsectionHeader('Anggota Tim Kerja', `${form.anggotaTim.length} anggota`);
  drawMemberGrid();

  subsectionHeader('Pertanyaan Pokok Jalur', form.jalur);
  drawPullQuote(`Pertanyaan Pokok Jalur ${form.jalur}`, PERTANYAAN_POKOK_BY_JALUR[form.jalur] || '-');

  const hasDeskripsiTujuan =
    Boolean(form.deskripsiSingkat?.trim()) ||
    Boolean(form.tujuanUmum?.trim()) ||
    Boolean(form.konteksKebutuhan?.trim()) ||
    Boolean(form.hasilDiharapkan?.trim());
  if (hasDeskripsiTujuan) {
    subsectionHeader('Deskripsi & Tujuan Materi', 'Opsional');
    drawFieldGrid(
      [
        { label: 'Deskripsi Singkat', value: form.deskripsiSingkat?.trim() || '' },
        { label: 'Tujuan Umum', value: form.tujuanUmum?.trim() || '' },
        { label: 'Konteks Kebutuhan', value: form.konteksKebutuhan?.trim() || '' },
        { label: 'Hasil Diharapkan', value: form.hasilDiharapkan?.trim() || '' },
      ],
      2
    );
  }

  const hasKonteksSasaran =
    (form.jenjangSasaran?.length ?? 0) > 0 ||
    Boolean(form.profilPeserta?.trim()) ||
    typeof form.estimasiPeserta === 'number';
  if (hasKonteksSasaran) {
    subsectionHeader('Konteks Sasaran');
    if ((form.jenjangSasaran?.length ?? 0) > 0) {
      drawChipCard('Jenjang Sasaran', form.jenjangSasaran!);
    }
    drawFieldGrid(
      [
        ...(form.profilPeserta?.trim()
          ? [{ label: 'Profil Peserta', value: form.profilPeserta.trim() }]
          : []),
        ...(typeof form.estimasiPeserta === 'number'
          ? [
              {
                label: 'Estimasi Peserta per Sesi',
                value: `${form.estimasiPeserta} orang`,
              },
            ]
          : []),
      ],
      2
    );
  }

  const hasRujukanMandat =
    (form.sumberRujukan?.length ?? 0) > 0 ||
    Boolean(form.kodeKatalog2021?.trim()) ||
    Boolean(form.mandat?.trim()) ||
    Boolean(form.gelombang) ||
    Boolean(form.outputGelombang);
  if (hasRujukanMandat) {
    subsectionHeader('Rujukan & Mandat');
    if ((form.sumberRujukan?.length ?? 0) > 0) {
      drawChipCard('Sumber Rujukan', form.sumberRujukan!);
    }
    drawFieldGrid(
      [
        ...(form.kodeKatalog2021?.trim()
          ? [{ label: 'Kode Katalog 2021', value: form.kodeKatalog2021.trim() }]
          : []),
        ...(form.mandat?.trim() ? [{ label: 'Mandat', value: form.mandat.trim() }] : []),
        ...(form.gelombang || form.outputGelombang
          ? [
              {
                label: 'Gelombang & Output',
                value: `Gelombang: ${form.gelombang || '-'} · Output: ${form.outputGelombang || '-'}`,
              },
            ]
          : []),
      ],
      2
    );
  }

  const hasSiklusBina =
    (form.rumahTerlibat?.length ?? 0) > 0 ||
    (form.bentukKegiatan?.length ?? 0) > 0 ||
    Boolean(form.durasi?.trim()) ||
    (form.limaArea?.length ?? 0) > 0;
  if (hasSiklusBina) {
    subsectionHeader('Siklus Bina', 'Empat Rumah & Lima Area');
    if ((form.rumahTerlibat?.length ?? 0) > 0) {
      drawChipCard('Rumah Terlibat', form.rumahTerlibat!);
    }
    if ((form.bentukKegiatan?.length ?? 0) > 0) {
      drawChipCard('Bentuk Kegiatan', form.bentukKegiatan!);
    }
    if (form.durasi?.trim()) {
      drawFieldGrid([{ label: 'Durasi', value: form.durasi.trim() }], 1);
    }
    if ((form.limaArea?.length ?? 0) > 0) {
      if (form.durasi?.trim()) y += 4;
      drawChipCard('Lima Area Pelayanan', form.limaArea!);
    }
  }

  if (form.status !== 'Dihapus') {
    const profilMap = new Map(PROFIL_PEMIMPIN.map((p) => [p.id, p.nama]));

    // LANGKAH 1
    sectionHeader('02', 'Langkah 1 dari 5 · Kemampuan Utama', 'Kemampuan Utama (KU)');
    const kuIds = getSelectedKuIds(form.step1);
    if (kuIds.length === 0) {
      drawFieldGrid([{ label: 'Pilihan KU', value: 'Belum dipilih.' }], 1);
    } else {
      kuIds.forEach((id, idx) => {
        const ku = KEMAMPUAN_UTAMA.find((item) => item.id === id);
        if (!ku) return;
        drawEntryCard(
          String(idx + 1).padStart(2, '0'),
          `KU #${ku.id}`,
          ku.nama,
          undefined,
          `Profil ${ku.profilId}: ${profilMap.get(ku.profilId) || ''}`
        );
      });
    }

    // LANGKAH 2
    sectionHeader('03', 'Langkah 2 dari 5 · Karakter Kristus', 'Karakter Kristus');
    const karIds = getSelectedKarakterIds(form.step2);
    if (karIds.length === 0) {
      drawFieldGrid([{ label: 'Pilihan Karakter', value: 'Belum dipilih.' }], 1);
    } else {
      karIds.forEach((id, idx) => {
        const kar = KARAKTER_KRISTUS.find((item) => item.id === id);
        if (!kar) return;
        drawEntryCard(
          String(idx + 1).padStart(2, '0'),
          `Karakter #${kar.id}`,
          kar.nama,
          kar.definisi
        );
      });
    }

    // LANGKAH 3
    sectionHeader('04', 'Langkah 3 dari 5 · Perilaku Kunci', 'Perilaku Kunci (PK)');
    const pkIds = getSelectedPkIds(form.step3);
    if (pkIds.length === 0) {
      drawFieldGrid([{ label: 'Pilihan PK', value: 'Belum dipilih.' }], 1);
    } else {
      pkIds.forEach((id, idx) => {
        const pk = PERILAKU_KUNCI.find((item) => item.id === id);
        if (!pk) return;
        drawEntryCard(
          String(idx + 1).padStart(2, '0'),
          `PK #${pk.id}`,
          pk.deskripsi,
          undefined,
          `Profil ${pk.profilId}: ${profilMap.get(pk.profilId) || ''}`
        );
      });
      const t2List = getT2IndicatorsForSelection(pkIds, karIds).slice(0, 12);
      if (t2List.length > 0) {
        subsectionHeader('Indikator Perilaku Teramati', `${t2List.length} indikator · Matriks T1–T2`);
        t2List.forEach((item) => {
          const tone: PillTone = item.tipe === 'L' ? 'success' : 'brand';
          const tagText = item.tipe === 'L' ? 'L · LANGSUNG' : 'P · PENGUAT';
          const contentX = left + 7;
          const contentW = contentWidth - 13;
          const titleText = `PK #${item.pkT1Id} · T2 #${item.t2.id} · ${item.karakterNama}`;
          const descSize = 8.4;
          const descLines = measureBlock(item.t2.deskripsi, contentW, {
            size: descSize,
            color: RGB.body,
            lineHeight: 1.4,
          });
          const irisanLines = item.t2.potensiIrisan
            ? measureBlock(`Potensi irisan: ${item.t2.potensiIrisan}`, contentW, {
                size: 7.6,
                color: RGB.faint,
                lineHeight: 1.35,
              })
            : null;
          const cardHeight =
            4 + 5 + 1.4 + 3 + 1.2 + descLines.height + (irisanLines ? 1.2 + irisanLines.height : 0) + 4;
          ensureSpace(cardHeight + 3);
          drawCard(left, y, contentWidth, cardHeight);
          drawPill(tagText, contentX, y + 4, { tone, size: 6, padX: 2.4, height: 4.8 });
          applyText('helvetica', 'bold', 7.4, RGB.ink);
          doc.text(fitText(titleText, contentW - 3), contentX + 3, y + 11.3);
          drawBlock(item.t2.deskripsi, contentX, y + 4 + 5 + 1.4 + 3 + 1.2, contentW, {
            size: descSize,
            color: RGB.body,
            lineHeight: 1.4,
          });
          if (item.t2.potensiIrisan) {
            drawBlock(
              `Potensi irisan: ${item.t2.potensiIrisan}`,
              contentX,
              y + 4 + 5 + 1.4 + 3 + 1.2 + descLines.height + 1.2,
              contentW,
              { size: 7.6, color: RGB.faint, lineHeight: 1.35 }
            );
          }
          y += cardHeight + 3;
        });
      }
    }

    // LANGKAH 4
    const ppr = form.step4.parameterPerRanah ?? {};
    sectionHeader(
      '05',
      `Langkah 4 dari 5 · TIK · ${form.step4.aiGenerated ? 'Draf AI' : 'Manual'}`,
      'Dimensi Kompetensi (TIK)'
    );
    drawTikGrid([
      {
        num: '01',
        title: 'Sikap Spiritual',
        value: form.step4.sikapSpiritual || '—',
        param: ppr.sikapSpiritual || undefined,
      },
      {
        num: '02',
        title: 'Sikap Sosial',
        value: form.step4.sikapSosial || '—',
        param: ppr.sikapSosial || undefined,
      },
      {
        num: '03',
        title: 'Pengetahuan',
        value: form.step4.pengetahuan || '—',
        param: ppr.pengetahuan || undefined,
      },
      {
        num: '04',
        title: 'Keterampilan',
        value: form.step4.keterampilan || '—',
        param: ppr.keterampilan || undefined,
      },
    ]);

    // LANGKAH 5
    sectionHeader('06', 'Langkah 5 dari 5 · Finalisasi', 'Tim Penulis & Pengajuan Materi');
    if (form.step5.status === 'submitted') {
      const submittedAt = form.step5.submittedAt
        ? `Diajukan pada ${new Date(form.step5.submittedAt).toLocaleString('id-ID')}.`
        : 'Form kerja kelompok telah difinalisasi.';
      drawCallout(
        'Form Kerja Kelompok Telah Disubmit',
        `${submittedAt} Dokumen siap diunduh oleh Tim Penulis dan Departemen PPSDI-PPK.`,
        'success'
      );
    }

    subsectionHeader('Usulan Tim Penulis', 'Maksimal 3 peran');
    drawWriterCards();

    if (form.step5.narasumber.nama.trim()) {
      const nar = form.step5.narasumber;
      subsectionHeader('Narasumber Pendamping', 'Opsional');
      drawFieldGrid(
        [
          { label: 'Nama Narasumber', value: nar.nama.trim() },
          { label: 'Asal / Institusi', value: nar.asal.trim() || '—' },
          { label: 'Bidang Keahlian', value: nar.keahlian.trim() || '—' },
        ],
        2
      );
    }

    subsectionHeader('Checklist Keseimbangan Tim');
    drawChecklistCard();

    // RINGKASAN CROSSCHECK
    sectionHeader('07', 'Ringkasan Kualitas · Crosscheck', 'Crosscheck Konsistensi');
    drawCrosscheckSection();
  }

  // Footer page stamp
  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    const footerLineY = pageHeight - 15;
    drawRule(left, right, footerLineY, RGB.line, 0.25);
    applyText('helvetica', 'normal', 6.7, RGB.faint);
    const printedAt = new Date().toLocaleString('id-ID');
    const footerLeft = fitText(
      `Modul Bina GPIB · ${form.kode || '—'} · ID ${form.id.slice(0, 8)} · Dicetak ${printedAt}`,
      contentWidth - 34
    );
    doc.text(footerLeft, left, footerLineY + 4);
    applyText('helvetica', 'bold', 6.8, RGB.brand);
    doc.text(`HALAMAN ${page} / ${pageCount}`, right, footerLineY + 4, { align: 'right' });
    doc.setFillColor(...RGB.accent);
    doc.rect(left, footerLineY - 0.5, 2.2, 1, 'F');
  }

  return doc;
}

function buildPdfFilename(form: WorkshopForm): string {
  const safeName = `${form.kode || 'form'}-${form.namaMateri || 'materi'}`
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .slice(0, 60);
  return `form-${safeName}.pdf`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

export function downloadFormPdf(form: WorkshopForm): void {
  const doc = generateFormPdf(form);
  const filename = buildPdfFilename(form);
  try {
    const blob = doc.output('blob');
    triggerBlobDownload(blob, filename);
  } catch {
    doc.save(filename);
  }
}

export function previewFormPdf(form: WorkshopForm): void {
  const doc = generateFormPdf(form);
  const filename = buildPdfFilename(form);
  try {
    const blob = doc.output('blob');
    const url = URL.createObjectURL(blob);
    const opened = window.open(url, '_blank', 'noopener');
    if (!opened) {
      // Popup blocked (common on mobile/PWA): fall back to direct download.
      triggerBlobDownload(blob, filename);
      return;
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch {
    doc.save(filename);
  }
}
