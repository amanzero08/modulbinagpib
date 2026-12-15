export type JalurMateri = 'Inti' | 'Kategorial' | 'Fungsional' | 'Area';
export type StatusMateri = 'Perelevansian' | 'Baru' | 'Dihapus';
export type SubmissionStatus = 'draft' | 'submitted';
export type PenulisPeran = 'teologis' | 'konteks' | 'pembelajaran';
export type GelombangMateri = 'Gel. 1' | 'Gel. 2' | 'Penyelarasan';
export type OutputGelombang = 'Silabus ringkas' | 'Modul lengkap';
export type SesiLokakarya = 'Hari ke-1' | 'Hari ke-2' | 'Hari ke-3';

export interface ProfilPemimpin {
  id: number;
  nama: string;
}

export interface KompetensiFundamental {
  id: number;
  nama: string;
}

export interface KemampuanUtama {
  id: number;
  profilId: number;
  nama: string;
}

export interface KarakterKristus {
  id: number;
  fundamentalId: number;
  nama: string;
  definisi: string;
}

export interface PerilakuKunci {
  id: number;
  profilId: number;
  deskripsi: string;
}

export interface PerilakuKunciT2 {
  id: number;
  karakterId: number;
  deskripsi: string;
  potensiIrisan?: string | null;
  catatan?: string | null;
}

export interface PerilakuKunciRelasi {
  pkT1Id: number;
  pkT2Id: number;
  tipe: 'L' | 'P';
}

export interface ParameterPemimpin {
  id: number;
  kode: string;
  nama: string;
  definisi: string;
  profilIds: number[];
}

export interface ParameterPerRanah {
  sikapSpiritual?: string;
  sikapSosial?: string;
  pengetahuan?: string;
  keterampilan?: string;
}

export interface AnggotaTim {
  nama: string;
  jemaat: string;
}

export interface AiRecommendationItem {
  rank: number;
  id: number;
  score: number;
  reason: string;
  nama?: string;
  profilId?: number;
  profilNama?: string;
}

export interface CrosscheckItem {
  type: 'pk_profil_match' | 'karakter_ku_alignment' | 'tik_reflection' | 'completeness';
  status: 'pass' | 'warning' | 'fail';
  message: string;
  suggestion: string | null;
}

export interface CrosscheckResult {
  overallScore: number;
  checks: CrosscheckItem[];
  source: 'ai' | 'structural';
  checkedAt: string;
}

export interface Step1Data {
  kuId1: number | null;
  kuId2: number | null;
  kuId3: number | null;
  aiScore?: AiRecommendationItem[];
}

export interface Step2Data {
  karakterId1: number | null;
  karakterId2: number | null;
  karakterId3: number | null;
  aiScore?: AiRecommendationItem[];
}

export interface Step3Data {
  pkId1: number | null;
  pkId2: number | null;
  pkId3: number | null;
  aiScore?: AiRecommendationItem[];
}

export interface Step4Data {
  sikapSpiritual: string;
  sikapSosial: string;
  pengetahuan: string;
  keterampilan: string;
  aiGenerated: boolean;
  parameterPerRanah?: ParameterPerRanah;
}

export interface TimPenulisEntry {
  peran: PenulisPeran;
  nama: string;
  asal: string;
}

export interface NarasumberEntry {
  keahlian: string;
  nama: string;
  asal: string;
}

export interface TimPenulisChecklist {
  ketigaPeranTerisi: boolean;
  campuranGender: boolean;
  generasiMuda: boolean;
  lintasJemaat: boolean;
  tenagaIntern: boolean;
}

export interface Step5Data {
  timPenulis: TimPenulisEntry[];
  narasumber: NarasumberEntry;
  checklist: TimPenulisChecklist;
  status: SubmissionStatus;
  submittedAt: string | null;
}

export interface WorkshopForm {
  id: string;
  kode: string;
  namaMateri: string;
  jalur: JalurMateri;
  status: StatusMateri;
  alasanHapus: string;
  anggotaTim: AnggotaTim[];
  // Kelompok B: Konteks Sasaran (opsional)
  jenjangSasaran?: string[];
  profilPeserta?: string;
  estimasiPeserta?: number | null;
  // Kelompok C: Deskripsi & Tujuan (opsional)
  deskripsiSingkat?: string;
  tujuanUmum?: string;
  konteksKebutuhan?: string;
  hasilDiharapkan?: string;
  // Kelompok D: Rujukan & Mandat (opsional)
  sumberRujukan?: string[];
  kodeKatalog2021?: string;
  mandat?: string;
  gelombang?: GelombangMateri | '';
  outputGelombang?: OutputGelombang | '';
  // Kelompok E: Siklus Bina: Empat Rumah (opsional)
  rumahTerlibat?: string[];
  bentukKegiatan?: string[];
  durasi?: string;
  limaArea?: string[];
  // Kelompok F: Identitas Kelompok Tambahan (opsional)
  tanggalPengisian?: string;
  sesiLokakarya?: SesiLokakarya | '';
  // Parameter Pemimpin Perubahan (opsional, dari Dokumen Manusia-SDI-Keluarga)
  parameterTerkait?: string[];
  step1: Step1Data;
  step2: Step2Data;
  step3: Step3Data;
  step4: Step4Data;
  step5: Step5Data;
  lastCrosscheck?: CrosscheckResult | null;
  createdAt: string;
  updatedAt: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Array<{ field: string; message: string }>;
}

export interface MasterDataBundle {
  version: string;
  profilPemimpin: ProfilPemimpin[];
  kemampuanUtama: KemampuanUtama[];
  kompetensiFundamental: KompetensiFundamental[];
  karakterKristus: KarakterKristus[];
  perilakuKunci: PerilakuKunci[];
  perilakuKunciT2: PerilakuKunciT2[];
  perilakuKunciRelasi: PerilakuKunciRelasi[];
  parameterPemimpin: ParameterPemimpin[];
}
