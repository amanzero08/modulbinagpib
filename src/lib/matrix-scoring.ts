import {
  KARAKTER_KRISTUS,
  PERILAKU_KUNCI,
  PERILAKU_KUNCI_RELASI,
  PERILAKU_KUNCI_T2,
} from '../data/master-data.ts';
import type { PerilakuKunciT2 } from '../types/form.ts';

export interface PkT1MatrixScore {
  pkT1Id: number;
  profilId: number;
  deskripsi: string;
  directCount: number; // Jumlah L (Langsung)
  supportCount: number; // Jumlah P (Penunjang)
  directKarakterIds: number[];
  supportKarakterIds: number[];
  matchedT2: Array<{ t2: PerilakuKunciT2; tipe: 'L' | 'P' }>;
  rawScore: number;
  normalizedScore: number; // 0-100
}

const t2ById = new Map(PERILAKU_KUNCI_T2.map((item) => [item.id, item]));
const relationsByT1 = new Map<number, Array<{ pkT2Id: number; tipe: 'L' | 'P' }>>();

for (const rel of PERILAKU_KUNCI_RELASI) {
  const list = relationsByT1.get(rel.pkT1Id);
  if (list) {
    list.push({ pkT2Id: rel.pkT2Id, tipe: rel.tipe });
  } else {
    relationsByT1.set(rel.pkT1Id, [{ pkT2Id: rel.pkT2Id, tipe: rel.tipe }]);
  }
}

export function scorePkT1AgainstKarakters(
  pkT1Id: number,
  karakterIds: number[]
): PkT1MatrixScore | null {
  const pk = PERILAKU_KUNCI.find((p) => p.id === pkT1Id);
  if (!pk) return null;

  const targetKarakters = new Set(karakterIds);
  const rels = relationsByT1.get(pkT1Id) ?? [];

  let directCount = 0;
  let supportCount = 0;
  const directKarakterSet = new Set<number>();
  const supportKarakterSet = new Set<number>();
  const matchedT2: Array<{ t2: PerilakuKunciT2; tipe: 'L' | 'P' }> = [];

  for (const rel of rels) {
    const t2 = t2ById.get(rel.pkT2Id);
    if (!t2 || !targetKarakters.has(t2.karakterId)) continue;
    matchedT2.push({ t2, tipe: rel.tipe });
    if (rel.tipe === 'L') {
      directCount += 1;
      directKarakterSet.add(t2.karakterId);
    } else {
      supportCount += 1;
      supportKarakterSet.add(t2.karakterId);
    }
  }

  for (const kid of directKarakterSet) {
    supportKarakterSet.delete(kid);
  }

  // L = 3 pts, P = 1 pt, plus 4 pts per distinct Karakter reached directly (L)
  const rawScore = directCount * 3 + supportCount + directKarakterSet.size * 4;
  return {
    pkT1Id,
    profilId: pk.profilId,
    deskripsi: pk.deskripsi,
    directCount,
    supportCount,
    directKarakterIds: Array.from(directKarakterSet),
    supportKarakterIds: Array.from(supportKarakterSet),
    matchedT2,
    rawScore,
    normalizedScore: 0,
  };
}

export function rankPkT1ForKarakters(
  karakterIds: number[],
  allowedProfilIds?: number[]
): PkT1MatrixScore[] {
  const candidates =
    allowedProfilIds && allowedProfilIds.length > 0
      ? PERILAKU_KUNCI.filter((pk) => allowedProfilIds.includes(pk.profilId))
      : PERILAKU_KUNCI;

  const scored = candidates
    .map((pk) => scorePkT1AgainstKarakters(pk.id, karakterIds))
    .filter((item): item is PkT1MatrixScore => item !== null)
    .sort((a, b) => {
      if (b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
      if (b.directCount !== a.directCount) return b.directCount - a.directCount;
      return b.supportCount - a.supportCount;
    });

  const maxRaw = scored[0]?.rawScore || 1;
  for (const item of scored) {
    item.normalizedScore =
      item.rawScore === 0 ? 0 : Math.min(99, Math.max(40, Math.round((item.rawScore / maxRaw) * 98)));
  }
  return scored;
}

export function getT2IndicatorsForSelection(
  pkT1Ids: number[],
  karakterIds: number[]
): Array<{ pkT1Id: number; tipe: 'L' | 'P'; t2: PerilakuKunciT2; karakterNama: string }> {
  const karakterMap = new Map(KARAKTER_KRISTUS.map((k) => [k.id, k.nama]));
  const result: Array<{
    pkT1Id: number;
    tipe: 'L' | 'P';
    t2: PerilakuKunciT2;
    karakterNama: string;
  }> = [];
  const seen = new Set<string>();

  for (const pkT1Id of pkT1Ids) {
    const scored = scorePkT1AgainstKarakters(pkT1Id, karakterIds);
    if (!scored) continue;
    for (const { t2, tipe } of scored.matchedT2) {
      const key = `${pkT1Id}:${t2.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({
        pkT1Id,
        tipe,
        t2,
        karakterNama: karakterMap.get(t2.karakterId) ?? `Karakter #${t2.karakterId}`,
      });
    }
  }

  return result.sort((a, b) => (a.tipe === b.tipe ? a.t2.id - b.t2.id : a.tipe === 'L' ? -1 : 1));
}

export function checkStep2To3MatrixAlignment(
  karakterIds: number[],
  pkT1Ids: number[]
): {
  status: 'pass' | 'warning' | 'fail';
  message: string;
  suggestion: string | null;
  directLinks: number;
  supportLinks: number;
} {
  if (karakterIds.length === 0 || pkT1Ids.length === 0) {
    return {
      status: 'warning',
      message: 'Pilih Karakter Kristus (Langkah 2) dan Perilaku Kunci (Langkah 3) untuk memeriksa matriks L/P/T.',
      suggestion: null,
      directLinks: 0,
      supportLinks: 0,
    };
  }

  let totalDirect = 0;
  let totalSupport = 0;
  const unlinkedPks: number[] = [];
  const supportOnlyPks: number[] = [];

  for (const pkId of pkT1Ids) {
    const score = scorePkT1AgainstKarakters(pkId, karakterIds);
    if (!score) continue;
    totalDirect += score.directCount;
    totalSupport += score.supportCount;
    if (score.directCount === 0 && score.supportCount === 0) {
      unlinkedPks.push(pkId);
    } else if (score.directCount === 0) {
      supportOnlyPks.push(pkId);
    }
  }

  if (unlinkedPks.length === pkT1Ids.length) {
    return {
      status: 'fail',
      message: `Perilaku Kunci terpilih (#${unlinkedPks.join(', #')}) hanya bertautan T (Tidak Langsung) dengan Karakter Kristus di Langkah 2.`,
      suggestion: 'Pilih Perilaku Kunci yang memiliki tautan L (Langsung) atau P (Penunjang) pada matriks T1↔T2.',
      directLinks: totalDirect,
      supportLinks: totalSupport,
    };
  }

  if (unlinkedPks.length > 0 || supportOnlyPks.length > 0) {
    const notes: string[] = [];
    if (unlinkedPks.length > 0) {
      notes.push(`PK #${unlinkedPks.join(', #')} berstatus T (Tidak Langsung)`);
    }
    if (supportOnlyPks.length > 0) {
      notes.push(`PK #${supportOnlyPks.join(', #')} hanya berstatus P (Penunjang)`);
    }
    return {
      status: 'warning',
      message: `Matriks T1↔T2 mencatat ${totalDirect} tautan L dan ${totalSupport} tautan P; ${notes.join('; ')}.`,
      suggestion: 'Pertimbangkan PK dengan tautan L (Langsung) agar ketercapaian Karakter Kristus lebih terukur.',
      directLinks: totalDirect,
      supportLinks: totalSupport,
    };
  }

  return {
    status: 'pass',
    message: `Semua Perilaku Kunci (${pkT1Ids.length}/${pkT1Ids.length}) memiliki tautan L (Langsung) ke Karakter Kristus terpilih (${totalDirect} L, ${totalSupport} P).`,
    suggestion: null,
    directLinks: totalDirect,
    supportLinks: totalSupport,
  };
}
