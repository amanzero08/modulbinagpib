import { MODUL_REFERENCE, type ModulReference } from '../data/modul-reference.ts';

/**
 * Normalize module code (e.g. "F4" -> "F-4", "a 5" -> "A-5") and look up
 * matching module reference, falling back to fuzzy module name match.
 */
export function findModul(kode: string, namaMateri?: string): ModulReference | undefined {
  const trimmed = (kode ?? '').trim();
  if (trimmed) {
    const normalized = trimmed.replace(/^([IKFA])[- ]?(\d+)/i, '$1-$2').toUpperCase();
    const byCode = MODUL_REFERENCE.find((m) => m.kode === normalized);
    if (byCode) return byCode;
  }

  const query = (namaMateri ?? '').trim().toLowerCase();
  if (!query) return undefined;

  return MODUL_REFERENCE.find(
    (m) =>
      query.includes(m.namaModul.toLowerCase()) ||
      m.namaModul.toLowerCase().includes(query) ||
      m.materiContoh.some((item) => item.toLowerCase().includes(query))
  );
}
