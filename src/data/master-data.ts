import type {
  KarakterKristus,
  KemampuanUtama,
  MasterDataBundle,
  PerilakuKunci,
  ProfilPemimpin,
  WorkshopForm,
} from '../types/form.ts';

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

export const KARAKTER_KRISTUS: KarakterKristus[] = [
  { id: 1, nama: 'Spiritualitas', definisi: 'Mengaku imannya kepada Yesus Kristus dan menghidupi persekutuan doa serta Firman sebagai sumber daya utama kepemimpinan.' },
  { id: 2, nama: 'Kebijaksanaan', definisi: 'Mengenali kehendak Allah dan mengambil keputusan dengan kejernihan nalar, kepekaan nurani, serta pertimbangan menyeluruh.' },
  { id: 3, nama: 'Kerendahan Hati', definisi: 'Menempatkan diri sebagai hamba Kristus yang mau belajar, mendengarkan, dan tidak mencari kemuliaan diri sendiri.' },
  { id: 4, nama: 'Integritas', definisi: 'Menunjukkan keselarasan antara iman, perkataan, dan perbuatan secara jujur dan konsisten di ruang pribadi maupun publik.' },
  { id: 5, nama: 'Kasih', definisi: 'Menerima dan mengupayakan kebaikan sesama secara tulus tanpa membeda-bedakan latar belakang.' },
  { id: 6, nama: 'Ketekunan', definisi: 'Setia menjalani panggilan pelayanan secara konsisten meskipun menghadapi tantangan, kelelahan, dan perubahan situasi.' },
  { id: 7, nama: 'Ketaatan', definisi: 'Tunduk kepada kehendak Allah serta menghormati tatanan gerejawi yang dibangun di atas kebenaran Firman.' },
  { id: 8, nama: 'Keadilan', definisi: 'Berpihak pada kebenaran, kesetaraan hak, dan pemulihan bagi pihak yang lemah atau terpinggirkan.' },
  { id: 9, nama: 'Pengayoman', definisi: 'Melindungi, mendampingi, dan menciptakan rasa aman bagi warga jemaat dalam pertumbuhan iman dan kehidupan.' },
  { id: 10, nama: 'Kejujuran', definisi: 'Menyampaikan fakta, pertanggungjawaban, dan sikap batin secara transparan serta dapat dipercaya.' },
  { id: 11, nama: 'Belas Kasih', definisi: 'Peka merasakan penderitaan sesama dan tergerak mengambil langkah nyata untuk memulihkan dan menolong.' },
  { id: 12, nama: 'Pengampunan', definisi: 'Melepaskan dendam dan membuka ruang rekonsiliasi demi keutuhan persekutuan tubuh Kristus.' },
  { id: 13, nama: 'Kesabaran', definisi: 'Mampu menahan diri, menghargai proses pertumbuhan orang lain, dan tetap tenang menghadapi perbedaan.' },
  { id: 14, nama: 'Keberanian Profetis', definisi: 'Berani menyuarakan kebenaran, keadilan, dan pembaruan secara santun namun tegas di tengah tekanan.' },
  { id: 15, nama: 'Keterbukaan', definisi: 'Bersedia menerima masukan, kritik yang membangun, serta perspektif baru lintas generasi dan konteks.' },
  { id: 16, nama: 'Inklusivitas', definisi: 'Menghadirkan ruang partisipasi yang setara bagi perempuan, anak, pemuda, lansia, dan penyandang disabilitas.' },
  { id: 17, nama: 'Kolaboratif', definisi: 'Membangun kerja sama saling menopang antar-pelayan, kategorial, jemaat, dan mitra masyarakat.' },
  { id: 18, nama: 'Akuntabilitas', definisi: 'Bertanggung jawab penuh atas mandat pelayanan, sumber daya gereja, dan dampak keputusan secara transparan.' },
  { id: 19, nama: 'Adaptabilitas', definisi: 'Luwes menyesuaikan metode dan pendekatan pelayanan dengan perubahan zaman tanpa kehilangan esensi Injil.' },
  { id: 20, nama: 'Kreativitas', definisi: 'Menghadirkan gagasan dan cara pembelajaran baru yang kontekstual, segar, dan memulihkan kehidupan.' },
  { id: 21, nama: 'Kemandirian', definisi: 'Mampu berdiri teguh dalam tanggung jawab pelayanan serta memberdayakan jemaat agar tidak bergantung pasif.' },
  { id: 22, nama: 'Resiliensi', definisi: 'Tangguh bangkit dari krisis, kegagalan, atau duka dengan pengharapan yang berakar pada kebangkitan Kristus.' },
  { id: 23, nama: 'Visioner', definisi: 'Memiliki pandangan jangka panjang yang terarah pada misi Allah dan masa depan generasi gereja.' },
  { id: 24, nama: 'Kedermawanan', definisi: 'Berbagi waktu, talenta, dan sumber daya dengan sukacita untuk menopang pekerjaan pelayanan dan diakonia.' },
  { id: 25, nama: 'Kesederhanaan', definisi: 'Hidup secukupnya, tidak berlebihan, dan menjadi teladan penatalayanan yang bertanggung jawab.' },
  { id: 26, nama: 'Kepedulian Ekologis', definisi: 'Menghormati seluruh ciptaan Allah dan mengambil langkah nyata menjaga kelestarian lingkungan hidup.' },
  { id: 27, nama: 'Etika Digital', definisi: 'Menggunakan teknologi informasi secara bijak, kritis, santun, dan berorientasi pada pembangunan iman.' },
  { id: 28, nama: 'Hormat kepada Sesama', definisi: 'Menghargai martabat setiap manusia sebagai gambar Allah dalam tutur kata, sikap, dan keputusan.' },
  { id: 29, nama: 'Ketenangan Batin', definisi: 'Menjaga damai sejahtera Kristus sehingga mampu memimpin dengan jernih saat menghadapi konflik atau krisis.' },
  { id: 30, nama: 'Empati', definisi: 'Mendengarkan secara mendalam pengalaman dan pergumulan orang lain sebelum memberi tanggapan atau arahan.' },
  { id: 31, nama: 'Pelayanan (Diakonia)', definisi: 'Menjadikan kepemimpinan sebagai tindakan melayani yang memberdayakan dan memerdekakan sesama.' },
  { id: 32, nama: 'Kesaksian (Marturia)', definisi: 'Menghadirkan nilai-nilai Kerajaan Allah secara nyata di keluarga, tempat kerja, dan ruang publik.' },
  { id: 33, nama: 'Persekutuan (Koinonia)', definisi: 'Merawat persatuan, solidaritas, dan kehangatan relasi di dalam tubuh Kristus yang beragam.' },
  { id: 34, nama: 'Semangat Ekumenis', definisi: 'Membangun persaudaraan dan kerja sama lintas denominasi gereja serta dialog lintas agama yang damai.' },
  { id: 35, nama: 'Pengharapan', definisi: 'Menyalakan optimisme iman bahwa Allah berkarya memulihkan gereja, masyarakat, dan keutuhan ciptaan.' },
];

export const PERILAKU_KUNCI: PerilakuKunci[] = [
  // Profil 1 (1-7)
  { id: 1, profilId: 1, deskripsi: 'Menyediakan waktu secara teratur untuk berdoa, membaca, dan merenungkan Firman Tuhan sebagai fondasi kepemimpinan.' },
  { id: 2, profilId: 1, deskripsi: 'Mengandalkan kehendak dan kedaulatan Allah dalam mengambil keputusan strategis maupun pastoral.' },
  { id: 3, profilId: 1, deskripsi: 'Mengakui keterbatasan diri secara rendah hati dan terbuka terhadap koreksi berdasarkan kebenaran Firman.' },
  { id: 4, profilId: 1, deskripsi: 'Menjadikan teladan Kristus yang melayani sebagai tolok ukur sikap di ruang pribadi, keluarga, dan publik.' },
  { id: 5, profilId: 1, deskripsi: 'Menolak praktik manipulatif dan menjaga kejujuran etis meskipun menghadapi kepentingan pribadi atau kelompok.' },
  { id: 6, profilId: 1, deskripsi: 'Memelihara keselarasan antara spiritualitas ibadah dan tindakan nyata dalam tugas sehari-hari.' },
  { id: 7, profilId: 1, deskripsi: 'Mendorong budaya refleksi teologis sebelum menetapkan arah program pembinaan atau pelayanan.' },

  // Profil 2 (8-14)
  { id: 8, profilId: 2, deskripsi: 'Mendengarkan aspirasi warga jemaat dari berbagai kelompok usia secara adil, santun, dan tanpa diskriminasi.' },
  { id: 9, profilId: 2, deskripsi: 'Menjalankan penatalayanan keuangan, aset, dan program gereja secara tertib, jujur, dan dapat dipertanggungjawabkan.' },
  { id: 10, profilId: 2, deskripsi: 'Memberikan pendampingan pastoral yang mengayomi bagi warga jemaat yang mengalami pergumulan atau krisis.' },
  { id: 11, profilId: 2, deskripsi: 'Menyelesaikan konflik di jemaat melalui pendekatan pemulihan, keadilan, dan kasih yang bermartabat.' },
  { id: 12, profilId: 2, deskripsi: 'Menegakkan etika pelayanan gerejawi dan mencegah segala bentuk penyalahgunaan wewenang.' },
  { id: 13, profilId: 2, deskripsi: 'Memastikan distribusi tanggung jawab dan manfaat pelayanan berlangsung adil dan setara.' },
  { id: 14, profilId: 2, deskripsi: 'Mengevaluasi mutu pelayanan secara berkala demi peningkatan kesejahteraan etis warga jemaat.' },

  // Profil 3 (15-21)
  { id: 15, profilId: 3, deskripsi: 'Membaca dinamika sosial, budaya, dan kebutuhan aktual warga jemaat sebagai dasar pembaruan pelayanan.' },
  { id: 16, profilId: 3, deskripsi: 'Merancang metode pembelajaran bina yang interaktif, kontekstual, dan relevan dengan realitas masa kini.' },
  { id: 17, profilId: 3, deskripsi: 'Menyesuaikan pendekatan pelayanan bagi generasi muda tanpa kehilangan akar teologi GPIB.' },
  { id: 18, profilId: 3, deskripsi: 'Mendorong uji coba program kreatif yang menghadirkan pemulihan nyata bagi keluarga dan jemaat.' },
  { id: 19, profilId: 3, deskripsi: 'Bersedia meninggalkan pola kerja yang tidak lagi relevan dan mengadopsi praktik baik yang transformatif.' },
  { id: 20, profilId: 3, deskripsi: 'Memfasilitasi ruang belajar lintas generasi agar wawasan jemaat terus bertumbuh.' },
  { id: 21, profilId: 3, deskripsi: 'Mendokumentasikan pembelajaran dari setiap inovasi untuk perbaikan kurikulum bina berkelanjutan.' },

  // Profil 4 (22-28)
  { id: 22, profilId: 4, deskripsi: 'Membangun struktur koordinasi dan pembagian peran tim pelayanan secara jelas dan transparan.' },
  { id: 23, profilId: 4, deskripsi: 'Melibatkan perempuan, anak, pemuda, lansia, dan penyandang disabilitas secara aktif dalam pengambilan keputusan.' },
  { id: 24, profilId: 4, deskripsi: 'Menciptakan ruang dialog yang aman dan setara sehingga setiap anggota tim berani menyampaikan gagasan.' },
  { id: 25, profilId: 4, deskripsi: 'Membangun sinergi lintas unit misioner, komisi, dan jemaat dalam pelaksanaan program bersama.' },
  { id: 26, profilId: 4, deskripsi: 'Menghargai kontribusi setiap pelayan dan merayakan keberhasilan sebagai hasil kerja kolaboratif.' },
  { id: 27, profilId: 4, deskripsi: 'Menyediakan aksesibilitas sarana dan informasi bagi warga dengan kebutuhan khusus.' },
  { id: 28, profilId: 4, deskripsi: 'Menyampaikan laporan perkembangan kerja secara terbuka kepada seluruh pemangku kepentingan jemaat.' },

  // Profil 5 (29-35)
  { id: 29, profilId: 5, deskripsi: 'Memanfaatkan perangkat digital secara bijak untuk memperluas jangkauan pembelajaran dan pelayanan jemaat.' },
  { id: 30, profilId: 5, deskripsi: 'Mengintegrasikan refleksi teologis dalam menyikapi perkembangan AI, media sosial, dan budaya digital.' },
  { id: 31, profilId: 5, deskripsi: 'Menghindari serta mengedukasi jemaat melawan hoaks, ujaran kebencian, dan penggunaan teknologi yang destruktif.' },
  { id: 32, profilId: 5, deskripsi: 'Menerapkan tata kelola kegiatan gereja yang ramah lingkungan, hemat energi, dan minim sampah.' },
  { id: 33, profilId: 5, deskripsi: 'Menggerakkan program keadilan ekologis bersama jemaat untuk merawat keutuhan ciptaan.' },
  { id: 34, profilId: 5, deskripsi: 'Mengembangkan literasi digital dan ekologis secara terpadu dalam materi pembinaan warga.' },
  { id: 35, profilId: 5, deskripsi: 'Memantau dampak sosial dan ekologis dari kebijakan serta sarana teknologi yang digunakan gereja.' },

  // Profil 6 (36-42)
  { id: 36, profilId: 6, deskripsi: 'Menanamkan nilai kepemimpinan Kristen dan keteladanan iman sejak lingkungan keluarga.' },
  { id: 37, profilId: 6, deskripsi: 'Merancang program kaderisasi dan pendampingan berkelanjutan bagi calon pemimpin generasi muda.' },
  { id: 38, profilId: 6, deskripsi: 'Menyusun peta jalan pelayanan jangka menengah dan panjang yang selaras dengan visi PKUPPG III.' },
  { id: 39, profilId: 6, deskripsi: 'Menunjukkan ketangguhan dan ketenangan dalam memimpin tim melewati situasi krisis atau ketidakpastian.' },
  { id: 40, profilId: 6, deskripsi: 'Membuka ruang regenerasi kepemimpinan dengan memberi kepercayaan dan pendelegasian nyata kepada kader muda.' },
  { id: 41, profilId: 6, deskripsi: 'Mengembangkan kapasitas resiliensi warga jemaat agar siap menghadapi tantangan sosial-ekonomi masa depan.' },
  { id: 42, profilId: 6, deskripsi: 'Menghubungkan visi pelayanan lokal jemaat dengan panggilan misioner dan ekumenis gereja secara luas.' },

  // Profil 7 (43-49)
  { id: 43, profilId: 7, deskripsi: 'Menghadirkan integritas dan etos kerja Kristen sebagai kesaksian iman di tempat kerja dan ruang publik.' },
  { id: 44, profilId: 7, deskripsi: 'Membangun kerja sama ekumenis dengan gereja-gereja lain dalam pelayanan kemanusiaan dan kesaksian bersama.' },
  { id: 45, profilId: 7, deskripsi: 'Menjalin dialog dan kolaborasi damai dengan tokoh serta komunitas lintas agama di masyarakat.' },
  { id: 46, profilId: 7, deskripsi: 'Menginisiasi program diakonia transformatif yang memberdayakan kemandirian ekonomi dan sosial warga rentan.' },
  { id: 47, profilId: 7, deskripsi: 'Menyuarakan keadilan secara profetis dan konstruktif bagi kelompok yang tertindas atau terpinggirkan.' },
  { id: 48, profilId: 7, deskripsi: 'Menggerakkan partisipasi warga jemaat dalam aksi solidaritas kebangsaan dan kemanusiaan.' },
  { id: 49, profilId: 7, deskripsi: 'Menjadi jembatan rekonsiliasi dan pembawa damai sejahtera di tengah keberagaman masyarakat Indonesia.' },
];

export const MASTER_DATA: MasterDataBundle = {
  profilPemimpin: PROFIL_PEMIMPIN,
  kemampuanUtama: KEMAMPUAN_UTAMA,
  karakterKristus: KARAKTER_KRISTUS,
  perilakuKunci: PERILAKU_KUNCI,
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
      pkId1: 2,
      pkId2: 8,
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
      karakterId1: 27,
      karakterId2: 26,
      karakterId3: 20,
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
          message: 'Karakter Etika Digital, Kepedulian Ekologis, dan Kreativitas sangat sinergis dengan KU terpilih.',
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
