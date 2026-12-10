export type UmkmOffer = {
  id: string;
  name: string;
  price: number;
  managedClass: 'web' | 'sistem';
  description: string;
  features: readonly string[];
  revisionRounds: number;
};

export type ManagedCycle = 'monthly' | 'yearly';

export const umkmOffers: readonly UmkmOffer[] = [
  {
    id: 'mulai',
    name: 'Website Mulai',
    price: 750_000,
    managedClass: 'web',
    description: 'Untuk usaha mikro atau jasa lokal yang butuh profil, daftar layanan, lokasi, dan kontak WhatsApp rapi tanpa pusing mengurus teknis.',
    features: [
      '1 halaman terstruktur (maks. 6 bagian) siap dibuka mulus di ponsel & desktop',
      'Hingga 10 produk atau layanan dari materi Anda + tombol WhatsApp & peta lokasi',
      'Koneksi domain atas nama usaha Anda, SSL/HTTPS aktif, dan SEO dasar',
      'Sudah termasuk Layanan Kelola Web Bulan ke-1 (server, backup & jaga bug)',
      '1 tahap revisi terpusat sebelum website ditayangkan',
    ],
    revisionRounds: 1,
  },
  {
    id: 'tumbuh',
    name: 'Website Tumbuh',
    price: 1_750_000,
    managedClass: 'web',
    description: 'Untuk UMKM berkembang dengan katalog beragam, halaman produk terpisah, tanya jawab lengkap, dan jalur inquiry per produk.',
    features: [
      'Hingga 5 halaman terstruktur (profil, katalog, galeri, FAQ & kontak)',
      'Hingga 20 produk atau layanan dengan tombol tanya WhatsApp per produk',
      'Koneksi domain atas nama usaha Anda, SSL/HTTPS aktif, dan SEO dasar',
      'Sudah termasuk Layanan Kelola Web Bulan ke-1 (server, backup & jaga bug)',
      '2 tahap revisi terpusat sebelum website ditayangkan',
    ],
    revisionRounds: 2,
  },
  {
    id: 'alur',
    name: 'Sistem Satu Alur',
    price: 3_500_000,
    managedClass: 'sistem',
    description: 'Untuk usaha yang pesanan atau pekerjaannya sering tercecer di chat dan butuh 1 alur kerja internal yang rapi beserta datanya.',
    features: [
      'Pemetaan kebutuhan & perancangan 1 alur kerja prioritas (masuk → status → ringkas)',
      'Akses staf 1 tingkat izin (maks. 3 akun) lengkap dengan ekspor CSV data usaha',
      'Pengujian fungsi bersama (UAT) & panduan pemakaian sebelum dipakai tim Anda',
      'Sudah termasuk Layanan Kelola Sistem Bulan ke-1 (server, database & backup)',
      '2 tahap revisi terpusat sebelum sistem ditayangkan',
    ],
    revisionRounds: 2,
  },
] as const;

export const umkmInitialBudgetCeiling = 4_750_000;

export type ManagedPlan = {
  id: 'web' | 'sistem';
  name: string;
  forPackages: string;
  monthlyPrice: number;
  yearlyPrice: number;
  yearlySavings: number;
  summary: string;
  coreCare: readonly string[];
};

export const managedPlans: readonly ManagedPlan[] = [
  {
    id: 'web',
    name: 'Kelola Web',
    forPackages: 'Untuk Website Mulai & Website Tumbuh',
    monthlyPrice: 175_000,
    yearlyPrice: 1_750_000,
    yearlySavings: 350_000,
    summary: 'Website usaha tetap hidup, cepat, aman dengan SSL, dan dijaga perbaikan bug-nya tanpa Anda mengurus server sendiri.',
    coreCare: [
      'Hosting terkelola WUUS, sertifikat SSL/HTTPS, dan pemantauan error dasar',
      'Cadangan (backup) berkala agar konten website aman dipulihkan jika dibutuhkan',
      'Perbaikan bug pada kode yang dibangun WUUS (target respons hari kerja ≤ 1 hari kerja)',
    ],
  },
  {
    id: 'sistem',
    name: 'Kelola Sistem',
    forPackages: 'Untuk Sistem Satu Alur',
    monthlyPrice: 300_000,
    yearlyPrice: 3_000_000,
    yearlySavings: 600_000,
    summary: 'Mencakup seluruh perawatan web ditambah pemeliharaan database terpisah, backup data pesanan berkala, dan kelancaran ekspor CSV.',
    coreCare: [
      'Semua cakupan Kelola Web (hosting terkelola, SSL/HTTPS & perbaikan bug alur kerja)',
      'Pemeliharaan server & database terpisah khusus untuk alur kerja usaha Anda',
      'Backup data rutin serta pengecekan berkala fungsi input & ekspor laporan CSV',
    ],
  },
] as const;

export const cycleBenefits: Record<ManagedCycle, {
  label: string;
  tagline: string;
  bullets: readonly string[];
  quotaLabel: string;
}> = {
  monthly: {
    label: 'Bayar Bulanan (Fleksibel)',
    tagline: 'Ringan di arus kas tanpa mengikat kontrak setahun penuh.',
    quotaLabel: 'Kuota 1× update ringan per bulan',
    bullets: [
      'Arus kas ringan & bebas ikatan panjang — berhenti cukup beri tahu H-7 sebelum jatuh tempo.',
      'Tetap mendapat perawatan server penuh, SSL/HTTPS, backup berkala & perbaikan bug sejak hari ke-1.',
      'Kuota 1× permintaan update ringan setiap bulan (teks, harga, atau ganti foto eksisting).',
      'Bonus konsistensi bulan ke-6: pelanggan lancar 6 bulan berturut-turut mendapat 1× penyegaran banner promo gratis.',
    ],
  },
  yearly: {
    label: 'Bayar Tahunan (Hemat 2 Bulan)',
    tagline: 'Untuk usaha yang ingin tenang setahun penuh sambil menghemat biaya total.',
    quotaLabel: 'Kuota 2× update ringan per bulan',
    bullets: [
      'Gratis 2 bulan penuh — cukup bayar 10 bulan untuk masa aktif 12 bulan (hemat Rp350.000 s.d. Rp600.000).',
      'Perpanjangan 1 domain standar (.com / .id maks. Rp250.000/thn) tahun berikutnya diurus & ditanggung WUUS.',
      'Kuota update lebih lega 2×/bulan ditambah 1× audit mobile/SEO & penyegaran promo banner tahunan.',
      'Tarif dikunci penuh selama 12 bulan kontrak berjalan meski ada penyesuaian tarif baru.',
    ],
  },
} as const;

export const minorUpdateScope = {
  headline: 'Rincian pasti 1× permintaan update ringan',
  turnaround: 'Dikumpulkan terpusat dalam 1 pesan WA/Email · selesai 1–3 hari kerja · kuota bulan berjalan tidak menumpuk ke bulan berikutnya.',
  included: [
    'Ubah teks & informasi usaha: hingga 3 blok teks pada bagian yang sudah ada (mis. promo bulanan, jam operasional, pengumuman libur).',
    'Ubah harga / daftar produk eksisting: perbarui hingga 5 item harga/status yang ada (atau tambah/ganti maks. 2 item baru pada tata letak kartu yang sama selama kuota paket mencukupi).',
    'Ganti foto siap pakai: hingga 3 foto pada slot gambar eksisting (WUUS bantu rapikan ukuran/kompresi agar tetap ringan dibuka).',
  ],
  excludedNote: 'Untuk paket Tahunan (2×/bulan), Anda dapat mengirim hingga 2 momen perubahan terpisah setiap bulannya dengan batas item yang sama per permintaan.',
} as const;

export const scopeComparisonRows = [
  {
    category: 'Server, SSL & Backup',
    care: 'Hosting terkelola, sertifikat HTTPS/SSL, monitoring error dasar, backup berkala.',
    extra: 'Lonjakan trafik besar yang butuh server khusus (dedicated VPS) atau akun enterprise terpisah.',
  },
  {
    category: 'Bug & Keamanan Dasar',
    care: 'Perbaikan kesalahan fungsi (bug) dari kode WUUS & pembaruan keamanan rutin dependency.',
    extra: 'Kerusakan akibat DNS/akun diubah sendiri/pihak ketiga tanpa koordinasi WUUS.',
  },
  {
    category: 'Konten & Tampilan',
    care: 'Perubahan ringan sesuai kuota (1×/bln Bulanan · 2×/bln Tahunan): teks, harga/item eksisting & ganti foto.',
    extra: 'Tambah halaman baru (mulai Rp250.000), ubah struktur layout total (redesign), atau tambah bahasa asing.',
  },
  {
    category: 'Fitur & Integrasi',
    care: 'Menjaga alur yang sudah disepakati & ekspor CSV tetap berjalan normal.',
    extra: 'Alur kerja baru, akun staf > 3, payment gateway otomatis, atau integrasi API berbayar pihak ketiga.',
  },
] as const;

export const fairExitRules = {
  title: 'Dikelola penuh, tanpa mengikat secara sepihak.',
  items: [
    {
      label: 'Domain tetap atas nama Anda',
      detail: 'Alamat website (.com/.id) didaftarkan memakai identitas usaha Anda. WUUS mengelola teknisnya, bukan menyandera kepemilikannya.',
    },
    {
      label: 'Masa tenggang tagihan 14 hari',
      detail: 'Pengingat dikirim H-7. Jika terlambat, website tetap hidup 14 hari kalender sebelum dijeda sementara (suspend) dan diarsipkan pada hari ke-45.',
    },
    {
      label: 'Berhenti kapan saja & terima ekspor file',
      detail: 'Setelah menyelesaikan periode aktif (H-7 untuk bulanan atau akhir tahun untuk tahunan), Anda berhak membawa domain beserta ekspor file statis/konten (+ CSV untuk sistem).',
    },
    {
      label: 'Tanpa biaya kejutan',
      detail: 'Penambahan halaman atau fitur baru selalu diawali kutipan tertulis; tidak ada yang dikerjakan sebelum Anda menyetujui biaya dan estimasinya.',
    },
  ],
} as const;

const WA = 'https://wa.me/6281383521750';
export const rupiah = (amount: number) => `Rp${amount.toLocaleString('id-ID')}`;

export function umkmInquiry(offer: UmkmOffer, cycle: ManagedCycle = 'monthly') {
  const plan = managedPlans.find((item) => item.id === offer.managedClass);
  const cycleText = plan
    ? cycle === 'yearly'
      ? `Kelola Tahunan (${rupiah(plan.yearlyPrice)}/thn)`
      : `Kelola Bulanan (${rupiah(plan.monthlyPrice)}/bln)`
    : '';
  return `${WA}?text=${encodeURIComponent(
    `Halo WUUS, saya ingin konsultasi Buat & Kelola paket ${offer.name} (buat ${rupiah(offer.price)}, sudah termasuk Kelola Bulan ke-1)${cycleText ? ` + rencana ${cycleText}` : ''}.\nJenis usaha:\nKota:\nKebutuhan utama:`,
  )}`;
}

export function umkmGeneralInquiry() {
  return `${WA}?text=${encodeURIComponent(
    'Halo WUUS, saya ingin konsultasi Buat & Kelola Website usaha.\nJenis usaha:\nKota:\nKebutuhan utama:',
  )}`;
}
