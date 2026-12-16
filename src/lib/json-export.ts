import { buildExportPayload } from './form-logic.ts';
import type { WorkshopForm } from '../types/form.ts';

/** Lightweight JSON export (no heavy PDF dependencies). */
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
