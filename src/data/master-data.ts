import excelMaster from './excel-master.json' with { type: 'json' };
import type {
  KarakterKristus,
  KemampuanUtama,
  KompetensiFundamental,
  MasterDataBundle,
  ParameterPemimpin,
  PerilakuKunci,
  PerilakuKunciRelasi,
  PerilakuKunciT2,
  ProfilPemimpin,
  WorkshopForm,
} from '../types/form.ts';

export const MASTER_DATA_VERSION: string = excelMaster.version;

export const PARAMETER_PEMIMPIN: ParameterPemimpin[] = [
  {
    id: 1,
    kode: 'P1',
    nama: 'Kepemimpinan Kenotis-Integritas Berbasis Kedaulatan Allah',
    definisi: 'Model kepemimpinan yang berpusat pada Kristus melalui pengosongan ego (kenosis), penolakan hak istimewa, serta kepemimpinan diri yang transparan dan akuntabel.',
    profilIds: [1],
  },
  {
    id: 2,
    kode: 'P2',
    nama: 'Penatalayanan Kovenantal & Kesejahteraan Etis',
    definisi: 'Komitmen kovenantal dalam integritas kata dan hati, ruang hangat keluarga, serta tata kelola kolektif-kolegial yang patuh pada Tata Gereja dan adil.',
    profilIds: [2],
  },
  {
    id: 3,
    kode: 'P3',
    nama: 'Kepemimpinan Transformatif, Adaptif & Pembelajar Kontekstual',
    definisi: 'Kapasitas mengasah nalar, mengelola perubahan, menyambut inovasi dengan optimisme iman, dan mengembangkan pembelajaran kontekstual lintas generasi.',
    profilIds: [3],
  },
  {
    id: 4,
    kode: 'P4',
    nama: 'Orkestrasi Kolaboratif, Inklusif dan Guardian Kemajemukan',
    definisi: 'Kapasitas kepemimpinan publik untuk meruntuhkan ego sektoral, membangun komunikasi dialogis yang setara, dan merajut kemitraan inklusif.',
    profilIds: [4],
  },
  {
    id: 5,
    kode: 'P5',
    nama: 'Kepemimpinan Tekno-Teologis dan Keadilan Ekologis-Sistemik',
    definisi: 'Kepemimpinan inkarnasional yang mengintegrasikan IPTEK dan platform digital sebagai instrumen profetis-restoratif untuk merawat Oikos dan keadilan ekologis.',
    profilIds: [5],
  },
  {
    id: 6,
    kode: 'P6',
    nama: 'Kepemimpinan Resilien Berwawasan Warisan Eskatologis',
    definisi: 'Ketangguhan mental yang digerakkan optimisme iman, berorientasi pada investasi karakter, estafet kepemimpinan lintas generasi, serta ketahanan finansial yang sehat.',
    profilIds: [6],
  },
  {
    id: 7,
    kode: 'P7',
    nama: 'Kepemimpinan Misioner, Ekumenis dan Diakonal-Profetis',
    definisi: 'Kepemimpinan yang diutus untuk bersaksi (marturia), membangun kerja sama ekumenis dan lintas agama, serta menghidupi diakonia yang memberdayakan dan menyuarakan keadilan secara profetis.',
    profilIds: [7],
  },
];

export const PROFIL_PEMIMPIN: ProfilPemimpin[] = [
  { id: 1, nama: 'Pemimpin yang bergantung pada kedaulatan Allah' },
  { id: 2, nama: 'Pemimpin yang etis, mengayomi, dan berkualitas dalam penatalayanan' },
  { id: 3, nama: 'Pemimpin yang tanggap terhadap perubahan zaman' },
  { id: 4, nama: 'Pemimpin yang kolaboratif dan inklusif' },
  { id: 5, nama: 'Pemimpin yang responsif terhadap perkembangan teknologi dan persoalan ekologis' },
  { id: 6, nama: 'Pemimpin yang visioner dan tangguh' },
  { id: 7, nama: 'Pemimpin yang diutus untuk bersaksi dan melayani' },
];

export const KEMAMPUAN_UTAMA: KemampuanUtama[] = [
  { id: 1, profilId: 1, nama: 'Memimpin dengan kerendahan hati, kejujuran etis, dan berpijak pada kebenaran.' },
  { id: 2, profilId: 1, nama: 'Meneladani karakter Kristus yang melayani sebagai dasar seluruh tindakan kepemimpinannya, baik di ruang pribadi, keluarga, maupun publik.' },
  { id: 3, profilId: 2, nama: 'Merangkul seluruh warga jemaat dari berbagai kelompok usia secara inklusif dalam keadilan dan kesetaraan.' },
  { id: 4, profilId: 2, nama: 'Mewujudkan keadilan dan pemulihan kehidupan dalam integritas untuk menghadirkan kesejahteraan etis.' },
  { id: 5, profilId: 3, nama: 'Menghadirkan pelayanan yang adaptif dengan semangat transformatif.' },
  { id: 6, profilId: 3, nama: 'Berinovasi dan mengembangkan pembelajaran yang kontekstual, termasuk bagi generasi muda, dalam rangka kehidupan yang memulihkan.' },
  { id: 7, profilId: 4, nama: 'Menjunjung tinggi peran kepemimpinan kolaboratif dengan tata kelola yang jelas dan transparan.' },
  { id: 8, profilId: 4, nama: 'Memfasilitasi peran berbagai kelompok, termasuk perempuan, anak, generasi muda, dan penyandang disabilitas, untuk berkontribusi secara kolaboratif.' },
  { id: 9, profilId: 5, nama: 'Merespons era digital secara tepat melalui integrasi tekno-teologis untuk mewujudkan keadilan ekologis-sistemik dalam relasionalitas dengan sesama ciptaan.' },
  { id: 10, profilId: 5, nama: 'Mengembangkan tata kelola untuk menjawab krisis lingkungan dan penggunaan teknologi yang destruktif.' },
  { id: 11, profilId: 6, nama: 'Membentuk kader kepemimpinan generasi muda sejak dari keluarga.' },
  { id: 12, profilId: 6, nama: 'Menyiapkan generasi tangguh yang visioner dan memiliki resiliensi untuk mewujudkan pelayanan yang misioner dan ekumenis dalam konteks pribadi, keluarga, gereja, serta masyarakat.' },
  { id: 13, profilId: 7, nama: 'Menghadirkan kesaksian iman di tempat kerja, masyarakat, dan bangsa, serta membangun kerja sama ekumenis dan lintas agama.' },
  { id: 14, profilId: 7, nama: 'Menghidupi diakonia yang memberdayakan serta menyuarakan keadilan bagi yang tertindas secara profetis.' },
];

export const KOMPETENSI_FUNDAMENTAL: KompetensiFundamental[] =
  excelMaster.kompetensiFundamental;

export const KARAKTER_KRISTUS: KarakterKristus[] = excelMaster.karakterKristus;

export const PERILAKU_KUNCI: PerilakuKunci[] = excelMaster.perilakuKunci;

export const PERILAKU_KUNCI_T2: PerilakuKunciT2[] = excelMaster.perilakuKunciT2;

export const PERILAKU_KUNCI_RELASI: PerilakuKunciRelasi[] =
  excelMaster.perilakuKunciRelasi as PerilakuKunciRelasi[];

export const MASTER_DATA: MasterDataBundle = {
  version: MASTER_DATA_VERSION,
  profilPemimpin: PROFIL_PEMIMPIN,
  kemampuanUtama: KEMAMPUAN_UTAMA,
  kompetensiFundamental: KOMPETENSI_FUNDAMENTAL,
  karakterKristus: KARAKTER_KRISTUS,
  perilakuKunci: PERILAKU_KUNCI,
  perilakuKunciT2: PERILAKU_KUNCI_T2,
  perilakuKunciRelasi: PERILAKU_KUNCI_RELASI,
  parameterPemimpin: PARAMETER_PEMIMPIN,
};

export const SEED_FORMS: WorkshopForm[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    kode: 'F4',
    namaMateri: 'Pemendetaan',
    jalur: 'Fungsional',
    status: 'Perelevansian',
    alasanHapus: '',
    anggotaTim: [
      { nama: 'Pdt. Nitis Harsono', jemaat: 'Majelis Sinode XXII' },
      { nama: 'Pdt. Ester Simanjuntak', jemaat: 'GPIB Paulus Jakarta' },
      { nama: 'Pnt. Daniel Pattinama', jemaat: 'Mupel Jakarta Pusat' },
    ],
    step1: {
      kuId1: 2,
      kuId2: 3,
      kuId3: 12,
      aiScore: [
        {
          rank: 1,
          id: 2,
          score: 95,
          reason: 'Materi Pemendetaan memerlukan dasar pelayanan yang meneladani Kristus bagi pendeta dari jenjang Pra-Vikariat hingga Purnabakti.',
        },
        {
          rank: 2,
          id: 3,
          score: 88,
          reason: 'Pendeta berperan merangkul seluruh kelompok usia jemaat secara inklusif dalam keadilan dan kesetaraan.',
        },
        {
          rank: 3,
          id: 12,
          score: 83,
          reason: 'Pemendetaan mencakup kesiapan generasi penerus yang tangguh, visioner, dan berwawasan ekumenis.',
        },
      ],
    },
    step2: {
      karakterId1: 1,
      karakterId2: 31,
      karakterId3: 6,
    },
    step3: {
      pkId1: 1,
      pkId2: 41,
      pkId3: 40,
    },
    step4: {
      sikapSpiritual:
        'Menghayati panggilan pemendetaan sebagai wujud ketaatan dan ketergantungan mutlak pada kedaulatan Allah, serta meneladani karakter Kristus yang melayani dengan spiritualitas dan ketekunan.',
      sikapSosial:
        'Melibatkan dan merangkul seluruh warga jemaat secara inklusif, adil, dan penuh hormat, serta secara aktif mendengarkan aspirasi lintas generasi.',
      pengetahuan:
        'Memahami teologi pemendetaan, visi pelayanan yang misioner dan ekumenis, serta prinsip kepemimpinan pastoral yang etis dan tangguh di tengah perubahan zaman.',
      keterampilan:
        'Menyusun dan melaksanakan keputusan pelayanan berbasis kedaulatan Allah, serta merancang program pendampingan dan regenerasi kepemimpinan muda secara nyata di jemaat.',
      aiGenerated: true,
    },
    step5: {
      timPenulis: [
        { peran: 'teologis', nama: 'Pdt. Dr. Margaretha R.', asal: 'GPIB Immanuel Jakarta' },
        { peran: 'konteks', nama: 'Pdt. Yohanes Latuperissa', asal: 'Mupel Jawa Barat I' },
        { peran: 'pembelajaran', nama: 'Dkn. Ruth Situmorang', asal: 'GPIB Effatha DKI' },
      ],
      narasumber: {
        keahlian: 'Teologi Pastoral & Spiritualitas Pelayanan',
        nama: 'Pdt. Em. Samuel Tobing',
        asal: 'Departemen PPSDI-PPK',
      },
      checklist: {
        ketigaPeranTerisi: true,
        campuranGender: true,
        generasiMuda: true,
        lintasJemaat: true,
        tenagaIntern: true,
      },
      status: 'draft',
      submittedAt: null,
    },
    lastCrosscheck: {
      overallScore: 92,
      source: 'structural',
      checkedAt: '2026-12-09T09:15:00.000Z',
      checks: [
        {
          type: 'pk_profil_match',
          status: 'pass',
          message: 'Semua Perilaku Kunci (3/3) berasal dari Profil Pemimpin yang dipilih di Langkah 1.',
          suggestion: null,
        },
        {
          type: 'karakter_ku_alignment',
          status: 'pass',
          message: '3 Karakter Kristus selaras mendukung Kemampuan Utama pada Profil 1, 2, dan 6.',
          suggestion: null,
        },
        {
          type: 'tik_reflection',
          status: 'pass',
          message: 'Keempat dimensi TIK terisi lengkap dalam batas 500 karakter dan mencerminkan langkah sebelumnya.',
          suggestion: null,
        },
      ],
    },
    createdAt: '2026-12-09T08:30:00.000Z',
    updatedAt: '2026-12-09T09:20:00.000Z',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    kode: 'I1',
    namaMateri: 'Pemahaman Iman & Etika Digital Ekologis GPIB',
    jalur: 'Inti',
    status: 'Baru',
    alasanHapus: '',
    anggotaTim: [
      { nama: 'Pdt. Andreas Titaley', jemaat: 'GPIB Maranatha Bandung' },
      { nama: 'Sdr. Kevin Manafe', jemaat: 'GP Mupel Jabodetabek' },
    ],
    step1: {
      kuId1: 9,
      kuId2: 10,
      kuId3: 6,
    },
    step2: {
      karakterId1: 1,
      karakterId2: 22,
      karakterId3: 31,
    },
    step3: {
      pkId1: 30,
      pkId2: 33,
      pkId3: 16,
    },
    step4: {
      sikapSpiritual:
        'Menghayati tanggung jawab iman atas keutuhan ciptaan Allah dan panggilan etis di ruang digital sebagai bagian dari ibadah sejati.',
      sikapSosial:
        'Melibatkan warga jemaat lintas generasi dalam gerakan literasi digital yang sehat serta aksi keadilan ekologis bersama masyarakat sekitar.',
      pengetahuan:
        'Memahami kerangka tekno-teologis GPIB, akar krisis lingkungan hidup, serta metode pembelajaran kontekstual berbasis PKUPPG III.',
      keterampilan:
        'Menyusun panduan tata kelola kegiatan jemaat ramah lingkungan dan merancang modul literasi digital kreatif bagi pelkat dan keluarga.',
      aiGenerated: false,
    },
    step5: {
      timPenulis: [
        { peran: 'teologis', nama: 'Pdt. Andreas Titaley', asal: 'GPIB Maranatha Bandung' },
        { peran: 'konteks', nama: 'Pnt. Lidya Koesoema', asal: 'GPIB Petra Bogor' },
        { peran: 'pembelajaran', nama: 'Sdr. Kevin Manafe', asal: 'GP Mupel Jabodetabek' },
      ],
      narasumber: {
        keahlian: 'Ekoteologi & Tata Kelola Digital',
        nama: 'Dr. Hendra Wijaya',
        asal: 'Komisi Litbang GPIB',
      },
      checklist: {
        ketigaPeranTerisi: true,
        campuranGender: true,
        generasiMuda: true,
        lintasJemaat: true,
        tenagaIntern: true,
      },
      status: 'submitted',
      submittedAt: '2026-12-09T11:45:00.000Z',
    },
    lastCrosscheck: {
      overallScore: 95,
      source: 'structural',
      checkedAt: '2026-12-09T11:40:00.000Z',
      checks: [
        {
          type: 'pk_profil_match',
          status: 'pass',
          message: 'Semua Perilaku Kunci (3/3) sesuai dengan Profil 5 dan Profil 3 dari Langkah 1.',
          suggestion: null,
        },
        {
          type: 'karakter_ku_alignment',
          status: 'pass',
          message: 'Karakter Spiritualitas, Bertanggung jawab, dan Adaptif sangat sinergis dengan KU terpilih.',
          suggestion: null,
        },
        {
          type: 'tik_reflection',
          status: 'pass',
          message: 'Seluruh 4 dimensi TIK lengkap dan konsisten.',
          suggestion: null,
        },
      ],
    },
    createdAt: '2026-12-09T10:00:00.000Z',
    updatedAt: '2026-12-09T11:45:00.000Z',
  },
];

export const JENJANG_SASARAN_BY_JALUR: Record<
  'Inti' | 'Kategorial' | 'Fungsional' | 'Area',
  string[]
> = {
  Inti: [
    'Anak (SBA)',
    'Remaja (SBA/SBAH)',
    'Teruna (SBT/SBTH)',
    'Pemuda (SBP)',
    'Dewasa (SBU/SGDK)',
    'Lansia',
  ],
  Kategorial: ['PA', 'PT', 'GP', 'PKP', 'PKB', 'PKLU'],
  Fungsional: [
    'Pra-Vikariat',
    'Vikariat Tahun 1-2',
    'PDP',
    'PMP',
    'PLP',
    'PPP',
    'Keluarga Pendeta',
    'Diaken',
    'Penatua',
    'PHMJ',
    'BPPJ',
    'Pengurus Unit Misioner',
    'Pelayan PA-PT',
    'Kader Dasar',
    'Kader Lanjut',
    'Majelis Sinode',
    'Pegawai',
    'Fasilitator',
    'Narabina',
  ],
  Area: [
    'Keluarga di Masyarakat',
    'Pendidikan & Literasi',
    'Kesehatan Holistik',
    'Ekonomi Jemaat',
    'Lingkungan Hidup',
    'Kebangsaan',
    'Gereja Inklusif',
    'Era Digital',
    'Tempat Kerja',
  ],
};

export const PERTANYAAN_POKOK_BY_JALUR: Record<
  'Inti' | 'Kategorial' | 'Fungsional' | 'Area',
  string
> = {
  Inti: 'Siapa saya di hadapan Allah dan dalam GPIB?',
  Kategorial: 'Bagaimana saya hidup dalam keluarga dan persekutuan?',
  Fungsional: 'Tugas pelayanan apa yang saya pikul?',
  Area: 'Di medan mana saya membawa dampak?',
};

export const SUMBER_RUJUKAN_OPTIONS = [
  'PI',
  'AG',
  'TG',
  'TI',
  'PK',
  'KUR',
  'NTP',
  'NMSK',
  'K21',
] as const;

export const GELOMBANG_OPTIONS: Array<{ value: 'Gel. 1' | 'Gel. 2' | 'Penyelarasan'; label: string }> = [
  { value: 'Gel. 1', label: 'Gel. 1 (Des 26–Mar 27)' },
  { value: 'Gel. 2', label: 'Gel. 2 (Apr 27–Mar 28)' },
  { value: 'Penyelarasan', label: 'Penyelarasan' },
];

export const OUTPUT_GELOMBANG_OPTIONS = ['Silabus ringkas', 'Modul lengkap'] as const;

export const RUMAH_TERLIBAT_OPTIONS = [
  'Komunitas Orang Percaya',
  'Pembelajaran & Edukasi',
  'Peduli Sosial',
  'Penelitian & Pengembangan Inovasi',
] as const;

export const BENTUK_KEGIATAN_OPTIONS = [
  'Intrakurikuler',
  'Kokurikuler',
  'Ekstrakurikuler',
] as const;

export const LIMA_AREA_OPTIONS = [
  'Keluarga',
  'Jemaat',
  'Masyarakat',
  'Bangsa',
  'Ciptaan',
] as const;

export const SESI_LOKAKARYA_OPTIONS = ['Hari ke-1', 'Hari ke-2', 'Hari ke-3'] as const;

export const DOKUMEN_RUJUKAN = [
  { kode: 'PI', nama: 'Pemahaman Iman GPIB (2021)' },
  { kode: 'AG', nama: 'Akta Gereja (2025)' },
  { kode: 'TG', nama: 'Tata Gereja (2021/rev)' },
  { kode: 'TI', nama: 'Tata Ibadah (2025)' },
  { kode: 'PK', nama: 'PKUPPG III (2025)' },
  { kode: 'KUR', nama: 'Kurikulum GPIB PSR 2025' },
  { kode: 'NTP', nama: 'Kajian Parameter Pemimpin Perubahan (TPG)' },
  { kode: 'NMSK', nama: 'Naskah Manusia-SDI-Keluarga' },
  { kode: 'K21', nama: 'Katalog Materi Bina 2021' },
] as const;

export const EMPAT_RUMAH = [
  'Komunitas Orang Percaya',
  'Pembelajaran & Edukasi',
  'Peduli Sosial',
  'Penelitian & Pengembangan Inovasi',
] as const;

export const LIMA_AREA = ['Keluarga', 'Jemaat', 'Masyarakat', 'Bangsa', 'Ciptaan'] as const;
