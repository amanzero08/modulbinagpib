const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function buildCacheKey(kode: string, namaMateri: string, jalur: string): string {
  return `bagian0:${kode.trim().toUpperCase()}:${namaMateri.trim().toLowerCase()}:${jalur}`;
}

export function getCachedSuggestion<T>(
  kode: string,
  namaMateri: string,
  jalur: string
): T | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const key = buildCacheKey(kode, namaMateri, jalur);
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T; expires: number };
    if (!parsed || typeof parsed.expires !== 'number' || Date.now() > parsed.expires) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function setCachedSuggestion<T>(
  kode: string,
  namaMateri: string,
  jalur: string,
  data: T
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const key = buildCacheKey(kode, namaMateri, jalur);
    window.localStorage.setItem(
      key,
      JSON.stringify({
        data,
        expires: Date.now() + CACHE_TTL_MS,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedSuggestion(kode: string, namaMateri: string, jalur: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(buildCacheKey(kode, namaMateri, jalur));
  } catch {
    // Ignore
  }
}
