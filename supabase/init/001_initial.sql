-- ============================================================================
-- Aplikasi PWA Form Kerja Kelompok – Lokakarya Kolaboratif Modul–Materi Bina GPIB
-- Initial Supabase PostgreSQL Schema & Master Data Seed (PKUPPG III)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- MASTER DATA TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS public.profil_pemimpin (
  id INTEGER PRIMARY KEY,
  nama VARCHAR(255) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.kemampuan_utama (
  id INTEGER PRIMARY KEY,
  profil_id INTEGER NOT NULL REFERENCES public.profil_pemimpin(id),
  nama TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.karakter_kristus (
  id INTEGER PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  definisi TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.perilaku_kunci (
  id INTEGER PRIMARY KEY,
  profil_id INTEGER NOT NULL REFERENCES public.profil_pemimpin(id),
  deskripsi TEXT NOT NULL
);

-- ============================================
-- FORM TABLES
-- ============================================

CREATE TABLE IF NOT EXISTS public.form_groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  kode VARCHAR(20) NOT NULL,
  nama_materi VARCHAR(255) NOT NULL,
  jalur VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL,
  alasan_hapus TEXT,
  anggota_tim JSONB DEFAULT '[]'::jsonb,
  jenjang_sasaran JSONB,
  profil_peserta TEXT,
  estimasi_peserta INTEGER,
  deskripsi_singkat TEXT,
  tujuan_umum TEXT,
  konteks_kebutuhan TEXT,
  hasil_diharapkan TEXT,
  sumber_rujukan JSONB,
  kode_katalog_2021 VARCHAR(50),
  mandat VARCHAR(255),
  gelombang VARCHAR(20),
  output_gelombang VARCHAR(50),
  rumah_terlibat JSONB,
  bentuk_kegiatan JSONB,
  durasi VARCHAR(100),
  lima_area JSONB,
  tanggal_pengisian TIMESTAMPTZ,
  sesi_lokakarya VARCHAR(20),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.form_step1 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES public.form_groups(id) ON DELETE CASCADE UNIQUE,
  ku_id_1 INTEGER REFERENCES public.kemampuan_utama(id),
  ku_id_2 INTEGER REFERENCES public.kemampuan_utama(id),
  ku_id_3 INTEGER REFERENCES public.kemampuan_utama(id),
  ai_score JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.form_step2 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES public.form_groups(id) ON DELETE CASCADE UNIQUE,
  karakter_id_1 INTEGER REFERENCES public.karakter_kristus(id),
  karakter_id_2 INTEGER REFERENCES public.karakter_kristus(id),
  karakter_id_3 INTEGER REFERENCES public.karakter_kristus(id),
  ai_score JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.form_step3 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES public.form_groups(id) ON DELETE CASCADE UNIQUE,
  pk_id_1 INTEGER REFERENCES public.perilaku_kunci(id),
  pk_id_2 INTEGER REFERENCES public.perilaku_kunci(id),
  pk_id_3 INTEGER REFERENCES public.perilaku_kunci(id),
  ai_score JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.form_step4 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES public.form_groups(id) ON DELETE CASCADE UNIQUE,
  sikap_spiritual TEXT DEFAULT '',
  sikap_sosial TEXT DEFAULT '',
  pengetahuan TEXT DEFAULT '',
  keterampilan TEXT DEFAULT '',
  ai_generated BOOLEAN DEFAULT FALSE,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.form_step5 (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID NOT NULL REFERENCES public.form_groups(id) ON DELETE CASCADE UNIQUE,
  tim_penulis JSONB DEFAULT '[]'::jsonb,
  narasumber JSONB,
  checklist JSONB DEFAULT '{}'::jsonb,
  status VARCHAR(20) DEFAULT 'draft' NOT NULL,
  submitted_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  form_id UUID,
  tipe VARCHAR(50) NOT NULL,
  input_hash VARCHAR(64),
  output_tokens INTEGER,
  latency_ms INTEGER,
  cached BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ku_profil ON public.kemampuan_utama(profil_id);
CREATE INDEX IF NOT EXISTS idx_pk_profil ON public.perilaku_kunci(profil_id);
CREATE INDEX IF NOT EXISTS idx_form_created ON public.form_groups(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_logs_created ON public.ai_usage_logs(created_at DESC);

-- Enable Supabase Realtime Publication (idempotent)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_groups; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_step1; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_step2; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_step3; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_step4; EXCEPTION WHEN duplicate_object THEN NULL; END;
    BEGIN ALTER PUBLICATION supabase_realtime ADD TABLE public.form_step5; EXCEPTION WHEN duplicate_object THEN NULL; END;
  END IF;
END $$;

-- ============================================
-- SEED MASTER DATA: 7 PROFIL PEMIMPIN
-- ============================================
INSERT INTO public.profil_pemimpin (id, nama) VALUES
  (1, 'Pemimpin yang bergantung pada kedaulatan Allah'),
  (2, 'Pemimpin yang etis, mengayomi, dan berkualitas dalam penatalayanan'),
  (3, 'Pemimpin yang tanggap terhadap perubahan zaman'),
  (4, 'Pemimpin yang kolaboratif dan inklusif'),
  (5, 'Pemimpin yang responsif terhadap perkembangan teknologi dan persoalan ekologis'),
  (6, 'Pemimpin yang visioner dan tangguh'),
  (7, 'Pemimpin yang diutus untuk bersaksi dan melayani')
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- SEED MASTER DATA: 14 KEMAMPUAN UTAMA
-- ============================================
INSERT INTO public.kemampuan_utama (id, profil_id, nama) VALUES
  (1, 1, 'Memimpin dengan kerendahan hati, kejujuran etis, dan berpijak pada kebenaran.'),
  (2, 1, 'Meneladani karakter Kristus yang melayani sebagai dasar seluruh tindakan kepemimpinannya, baik di ruang pribadi, keluarga, maupun publik.'),
  (3, 2, 'Merangkul seluruh warga jemaat dari berbagai kelompok usia secara inklusif dalam keadilan dan kesetaraan.'),
  (4, 2, 'Mewujudkan keadilan dan pemulihan kehidupan dalam integritas untuk menghadirkan kesejahteraan etis.'),
  (5, 3, 'Menghadirkan pelayanan yang adaptif dengan semangat transformatif.'),
  (6, 3, 'Berinovasi dan mengembangkan pembelajaran yang kontekstual, termasuk bagi generasi muda, dalam rangka kehidupan yang memulihkan.'),
  (7, 4, 'Menjunjung tinggi peran kepemimpinan kolaboratif dengan tata kelola yang jelas dan transparan.'),
  (8, 4, 'Memfasilitasi peran berbagai kelompok, termasuk perempuan, anak, generasi muda, dan penyandang disabilitas, untuk berkontribusi secara kolaboratif.'),
  (9, 5, 'Merespons era digital secara tepat melalui integrasi tekno-teologis untuk mewujudkan keadilan ekologis-sistemik dalam relasionalitas dengan sesama ciptaan.'),
  (10, 5, 'Mengembangkan tata kelola untuk menjawab krisis lingkungan dan penggunaan teknologi yang destruktif.'),
  (11, 6, 'Membentuk kader kepemimpinan generasi muda sejak dari keluarga.'),
  (12, 6, 'Menyiapkan generasi tangguh yang visioner dan memiliki resiliensi untuk mewujudkan pelayanan yang misioner dan ekumenis dalam konteks pribadi, keluarga, gereja, serta masyarakat.'),
  (13, 7, 'Menghadirkan kesaksian iman di tempat kerja, masyarakat, dan bangsa, serta membangun kerja sama ekumenis dan lintas agama.'),
  (14, 7, 'Menghidupi diakonia yang memberdayakan serta menyuarakan keadilan bagi yang tertindas secara profetis.')
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- SEED MASTER DATA: 35 KARAKTER KRISTUS
-- ============================================
INSERT INTO public.karakter_kristus (id, nama, definisi) VALUES
  (1, 'Spiritualitas', 'Mengaku imannya kepada Yesus Kristus dan menghidupi persekutuan doa serta Firman sebagai sumber daya utama kepemimpinan.'),
  (2, 'Kebijaksanaan', 'Mengenali kehendak Allah dan mengambil keputusan dengan kejernihan nalar, kepekaan nurani, serta pertimbangan menyeluruh.'),
  (3, 'Kerendahan Hati', 'Menempatkan diri sebagai hamba Kristus yang mau belajar, mendengarkan, dan tidak mencari kemuliaan diri sendiri.'),
  (4, 'Integritas', 'Menunjukkan keselarasan antara iman, perkataan, dan perbuatan secara jujur dan konsisten di ruang pribadi maupun publik.'),
  (5, 'Kasih', 'Menerima dan mengupayakan kebaikan sesama secara tulus tanpa membeda-bedakan latar belakang.'),
  (6, 'Ketekunan', 'Setia menjalani panggilan pelayanan secara konsisten meskipun menghadapi tantangan, kelelahan, dan perubahan situasi.'),
  (7, 'Ketaatan', 'Tunduk kepada kehendak Allah serta menghormati tatanan gerejawi yang dibangun di atas kebenaran Firman.'),
  (8, 'Keadilan', 'Berpihak pada kebenaran, kesetaraan hak, dan pemulihan bagi pihak yang lemah atau terpinggirkan.'),
  (9, 'Pengayoman', 'Melindungi, mendampingi, dan menciptakan rasa aman bagi warga jemaat dalam pertumbuhan iman dan kehidupan.'),
  (10, 'Kejujuran', 'Menyampaikan fakta, pertanggungjawaban, dan sikap batin secara transparan serta dapat dipercaya.'),
  (11, 'Belas Kasih', 'Peka merasakan penderitaan sesama dan tergerak mengambil langkah nyata untuk memulihkan dan menolong.'),
  (12, 'Pengampunan', 'Melepaskan dendam dan membuka ruang rekonsiliasi demi keutuhan persekutuan tubuh Kristus.'),
  (13, 'Kesabaran', 'Mampu menahan diri, menghargai proses pertumbuhan orang lain, dan tetap tenang menghadapi perbedaan.'),
  (14, 'Keberanian Profetis', 'Berani menyuarakan kebenaran, keadilan, dan pembaruan secara santun namun tegas di tengah tekanan.'),
  (15, 'Keterbukaan', 'Bersedia menerima masukan, kritik yang membangun, serta perspektif baru lintas generasi dan konteks.'),
  (16, 'Inklusivitas', 'Menghadirkan ruang partisipasi yang setara bagi perempuan, anak, pemuda, lansia, dan penyandang disabilitas.'),
  (17, 'Kolaboratif', 'Membangun kerja sama saling menopang antar-pelayan, kategorial, jemaat, dan mitra masyarakat.'),
  (18, 'Akuntabilitas', 'Bertanggung jawab penuh atas mandat pelayanan, sumber daya gereja, dan dampak keputusan secara transparan.'),
  (19, 'Adaptabilitas', 'Luwes menyesuaikan metode dan pendekatan pelayanan dengan perubahan zaman tanpa kehilangan esensi Injil.'),
  (20, 'Kreativitas', 'Menghadirkan gagasan dan cara pembelajaran baru yang kontekstual, segar, dan memulihkan kehidupan.'),
  (21, 'Kemandirian', 'Mampu berdiri teguh dalam tanggung jawab pelayanan serta memberdayakan jemaat agar tidak bergantung pasif.'),
  (22, 'Resiliensi', 'Tangguh bangkit dari krisis, kegagalan, atau duka dengan pengharapan yang berakar pada kebangkitan Kristus.'),
  (23, 'Visioner', 'Memiliki pandangan jangka panjang yang terarah pada misi Allah dan masa depan generasi gereja.'),
  (24, 'Kedermawanan', 'Berbagi waktu, talenta, dan sumber daya dengan sukacita untuk menopang pekerjaan pelayanan dan diakonia.'),
  (25, 'Kesederhanaan', 'Hidup secukupnya, tidak berlebihan, dan menjadi teladan penatalayanan yang bertanggung jawab.'),
  (26, 'Kepedulian Ekologis', 'Menghormati seluruh ciptaan Allah dan mengambil langkah nyata menjaga kelestarian lingkungan hidup.'),
  (27, 'Etika Digital', 'Menggunakan teknologi informasi secara bijak, kritis, santun, dan berorientasi pada pembangunan iman.'),
  (28, 'Hormat kepada Sesama', 'Menghargai martabat setiap manusia sebagai gambar Allah dalam tutur kata, sikap, dan keputusan.'),
  (29, 'Ketenangan Batin', 'Menjaga damai sejahtera Kristus sehingga mampu memimpin dengan jernih saat menghadapi konflik atau krisis.'),
  (30, 'Empati', 'Mendengarkan secara mendalam pengalaman dan pergumulan orang lain sebelum memberi tanggapan atau arahan.'),
  (31, 'Pelayanan (Diakonia)', 'Menjadikan kepemimpinan sebagai tindakan melayani yang memberdayakan dan memerdekakan sesama.'),
  (32, 'Kesaksian (Marturia)', 'Menghadirkan nilai-nilai Kerajaan Allah secara nyata di keluarga, tempat kerja, dan ruang publik.'),
  (33, 'Persekutuan (Koinonia)', 'Merawat persatuan, solidaritas, dan kehangatan relasi di dalam tubuh Kristus yang beragam.'),
  (34, 'Semangat Ekumenis', 'Membangun persaudaraan dan kerja sama lintas denominasi gereja serta dialog lintas agama yang damai.'),
  (35, 'Pengharapan', 'Menyalakan optimisme iman bahwa Allah berkarya memulihkan gereja, masyarakat, dan keutuhan ciptaan.')
ON CONFLICT (id) DO NOTHING;

-- ============================================
-- SEED MASTER DATA: 49 PERILAKU KUNCI (7 PER PROFIL)
-- ============================================
INSERT INTO public.perilaku_kunci (id, profil_id, deskripsi) VALUES
  (1, 1, 'Menyediakan waktu secara teratur untuk berdoa, membaca, dan merenungkan Firman Tuhan sebagai fondasi kepemimpinan.'),
  (2, 1, 'Mengandalkan kehendak dan kedaulatan Allah dalam mengambil keputusan strategis maupun pastoral.'),
  (3, 1, 'Mengakui keterbatasan diri secara rendah hati dan terbuka terhadap koreksi berdasarkan kebenaran Firman.'),
  (4, 1, 'Menjadikan teladan Kristus yang melayani sebagai tolok ukur sikap di ruang pribadi, keluarga, dan publik.'),
  (5, 1, 'Menolak praktik manipulatif dan menjaga kejujuran etis meskipun menghadapi kepentingan pribadi atau kelompok.'),
  (6, 1, 'Memelihara keselarasan antara spiritualitas ibadah dan tindakan nyata dalam tugas sehari-hari.'),
  (7, 1, 'Mendorong budaya refleksi teologis sebelum menetapkan arah program pembinaan atau pelayanan.'),
  (8, 2, 'Mendengarkan aspirasi warga jemaat dari berbagai kelompok usia secara adil, santun, dan tanpa diskriminasi.'),
  (9, 2, 'Menjalankan penatalayanan keuangan, aset, dan program gereja secara tertib, jujur, dan dapat dipertanggungjawabkan.'),
  (10, 2, 'Memberikan pendampingan pastoral yang mengayomi bagi warga jemaat yang mengalami pergumulan atau krisis.'),
  (11, 2, 'Menyelesaikan konflik di jemaat melalui pendekatan pemulihan, keadilan, dan kasih yang bermartabat.'),
  (12, 2, 'Menegakkan etika pelayanan gerejawi dan mencegah segala bentuk penyalahgunaan wewenang.'),
  (13, 2, 'Memastikan distribusi tanggung jawab dan manfaat pelayanan berlangsung adil dan setara.'),
  (14, 2, 'Mengevaluasi mutu pelayanan secara berkala demi peningkatan kesejahteraan etis warga jemaat.'),
  (15, 3, 'Membaca dinamika sosial, budaya, dan kebutuhan aktual warga jemaat sebagai dasar pembaruan pelayanan.'),
  (16, 3, 'Merancang metode pembelajaran bina yang interaktif, kontekstual, dan relevan dengan realitas masa kini.'),
  (17, 3, 'Menyesuaikan pendekatan pelayanan bagi generasi muda tanpa kehilangan akar teologi GPIB.'),
  (18, 3, 'Mendorong uji coba program kreatif yang menghadirkan pemulihan nyata bagi keluarga dan jemaat.'),
  (19, 3, 'Bersedia meninggalkan pola kerja yang tidak lagi relevan dan mengadopsi praktik baik yang transformatif.'),
  (20, 3, 'Memfasilitasi ruang belajar lintas generasi agar wawasan jemaat terus bertumbuh.'),
  (21, 3, 'Mendokumentasikan pembelajaran dari setiap inovasi untuk perbaikan kurikulum bina berkelanjutan.'),
  (22, 4, 'Membangun struktur koordinasi dan pembagian peran tim pelayanan secara jelas dan transparan.'),
  (23, 4, 'Melibatkan perempuan, anak, pemuda, lansia, dan penyandang disabilitas secara aktif dalam pengambilan keputusan.'),
  (24, 4, 'Menciptakan ruang dialog yang aman dan setara sehingga setiap anggota tim berani menyampaikan gagasan.'),
  (25, 4, 'Membangun sinergi lintas unit misioner, komisi, dan jemaat dalam pelaksanaan program bersama.'),
  (26, 4, 'Menghargai kontribusi setiap pelayan dan merayakan keberhasilan sebagai hasil kerja kolaboratif.'),
  (27, 4, 'Menyediakan aksesibilitas sarana dan informasi bagi warga dengan kebutuhan khusus.'),
  (28, 4, 'Menyampaikan laporan perkembangan kerja secara terbuka kepada seluruh pemangku kepentingan jemaat.'),
  (29, 5, 'Memanfaatkan perangkat digital secara bijak untuk memperluas jangkauan pembelajaran dan pelayanan jemaat.'),
  (30, 5, 'Mengintegrasikan refleksi teologis dalam menyikapi perkembangan AI, media sosial, dan budaya digital.'),
  (31, 5, 'Menghindari serta mengedukasi jemaat melawan hoaks, ujaran kebencian, dan penggunaan teknologi yang destruktif.'),
  (32, 5, 'Menerapkan tata kelola kegiatan gereja yang ramah lingkungan, hemat energi, dan minim sampah.'),
  (33, 5, 'Menggerakkan program keadilan ekologis bersama jemaat untuk merawat keutuhan ciptaan.'),
  (34, 5, 'Mengembangkan literasi digital dan ekologis secara terpadu dalam materi pembinaan warga.'),
  (35, 5, 'Memantau dampak sosial dan ekologis dari kebijakan serta sarana teknologi yang digunakan gereja.'),
  (36, 6, 'Menanamkan nilai kepemimpinan Kristen dan keteladanan iman sejak lingkungan keluarga.'),
  (37, 6, 'Merancang program kaderisasi dan pendampingan berkelanjutan bagi calon pemimpin generasi muda.'),
  (38, 6, 'Menyusun peta jalan pelayanan jangka menengah dan panjang yang selaras dengan visi PKUPPG III.'),
  (39, 6, 'Menunjukkan ketangguhan dan ketenangan dalam memimpin tim melewati situasi krisis atau ketidakpastian.'),
  (40, 6, 'Membuka ruang regenerasi kepemimpinan dengan memberi kepercayaan dan pendelegasian nyata kepada kader muda.'),
  (41, 6, 'Mengembangkan kapasitas resiliensi warga jemaat agar siap menghadapi tantangan sosial-ekonomi masa depan.'),
  (42, 6, 'Menghubungkan visi pelayanan lokal jemaat dengan panggilan misioner dan ekumenis gereja secara luas.'),
  (43, 7, 'Menghadirkan integritas dan etos kerja Kristen sebagai kesaksian iman di tempat kerja dan ruang publik.'),
  (44, 7, 'Membangun kerja sama ekumenis dengan gereja-gereja lain dalam pelayanan kemanusiaan dan kesaksian bersama.'),
  (45, 7, 'Menjalin dialog dan kolaborasi damai dengan tokoh serta komunitas lintas agama di masyarakat.'),
  (46, 7, 'Menginisiasi program diakonia transformatif yang memberdayakan kemandirian ekonomi dan sosial warga rentan.'),
  (47, 7, 'Menyuarakan keadilan secara profetis dan konstruktif bagi kelompok yang tertindas atau terpinggirkan.'),
  (48, 7, 'Menggerakkan partisipasi warga jemaat dalam aksi solidaritas kebangsaan dan kemanusiaan.'),
  (49, 7, 'Menjadi jembatan rekonsiliasi dan pembawa damai sejahtera di tengah keberagaman masyarakat Indonesia.')
ON CONFLICT (id) DO NOTHING;

-- Permissive RLS / grants for Phase 1 (No Auth) workshop collaborative links
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;
