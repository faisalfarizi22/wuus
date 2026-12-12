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
    description: 'Pas untuk usaha rintisan atau jasa lokal yang ingin punya profil usaha, daftar layanan, lokasi Google Maps, dan tombol WhatsApp yang rapi.',
    features: [
      '1 halaman rapi (maks. 6 bagian), enak dibuka lewat HP maupun laptop',
      'Tampilkan hingga 10 produk atau layanan lengkap dengan tombol WhatsApp & peta lokasi',
      'Pakai nama domain usaha Anda sendiri, keamanan website (HTTPS), dan pengaturan dasar Google',
      'Sudah termasuk gratis biaya kelola bulan ke-1 (server, cadangan data & perbaikan error)',
      '1 kali putaran revisi sebelum website resmi tayang',
    ],
    revisionRounds: 1,
  },
  {
    id: 'tumbuh',
    name: 'Website Tumbuh',
    price: 1_750_000,
    managedClass: 'web',
    description: 'Cocok untuk UMKM yang produk atau jasanya sudah beragam dan butuh halaman katalog, galeri foto, serta tanya jawab pelanggan yang lengkap.',
    features: [
      'Hingga 5 halaman terpisah (beranda, katalog produk, galeri, tanya jawab & kontak)',
      'Hingga 20 produk atau layanan dengan tombol tanya langsung ke WhatsApp di tiap produk',
      'Pakai nama domain usaha Anda sendiri, keamanan website (HTTPS), dan pengaturan dasar Google',
      'Sudah termasuk gratis biaya kelola bulan ke-1 (server, cadangan data & perbaikan error)',
      '2 kali putaran revisi sebelum website resmi tayang',
    ],
    revisionRounds: 2,
  },
  {
    id: 'alur',
    name: 'Sistem Satu Alur',
    price: 3_500_000,
    managedClass: 'sistem',
    description: 'Untuk usaha yang pesanannya sering tercecer di chat dan butuh 1 alur kerja internal yang rapi agar mudah dipantau tim.',
    features: [
      'Diskusi alur usaha & pembuatan 1 alur kerja utama (pesanan masuk → proses → selesai)',
      'Akses hingga 3 akun staf dan data bisa diunduh kapan saja dalam format Excel (CSV)',
      'Uji coba bareng sebelum dipakai serta panduan penggunaan untuk tim Anda',
      'Sudah termasuk gratis biaya kelola sistem bulan ke-1 (server khusus, database & cadangan data)',
      '2 kali putaran revisi sebelum sistem resmi dipakai',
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
    summary: 'Website usaha Anda tetap aktif, cepat dibuka, aman dengan gembok HTTPS, dan langsung kami perbaiki bila ada error—tanpa Anda repot mengurus teknis.',
    coreCare: [
      'Hosting terkelola, keamanan website (HTTPS/gembok aman), dan pemantauan rutin agar tetap aktif',
      'Penyimpanan cadangan (backup) rutin sehingga isi website aman bila sewaktu-waktu perlu dipulihkan',
      'Perbaikan langsung bila ada error atau kendala teknis pada website (ditanggapi maks. 1 hari kerja)',
    ],
  },
  {
    id: 'sistem',
    name: 'Kelola Sistem',
    forPackages: 'Untuk Sistem Satu Alur',
    monthlyPrice: 300_000,
    yearlyPrice: 3_000_000,
    yearlySavings: 600_000,
    summary: 'Sudah mencakup seluruh perawatan web ditambah penjagaan server database terpisah, cadangan data pesanan rutin, dan kelancaran unduh data Excel (CSV).',
    coreCare: [
      'Semua manfaat Kelola Web (hosting terkelola, keamanan HTTPS & perbaikan error sistem)',
      'Perawatan server dan penyimpanan data (database) terpisah khusus untuk alur kerja usaha Anda',
      'Cadangan data pesanan berkala serta pengecekan rutin agar tombol unduh laporan Excel (CSV) selalu lancar',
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
    tagline: 'Ringan di pengeluaran bulanan dan tidak mengikat setahun penuh.',
    quotaLabel: 'Jatah 1× update ringan per bulan',
    bullets: [
      'Ringan di arus kas & bebas berhenti kapan saja—cukup kabari minimal 7 hari sebelum tanggal tagihan berikutnya.',
      'Tetap mendapat perawatan server penuh, keamanan HTTPS, cadangan data rutin, dan perbaikan error sejak hari pertama.',
      'Jatah 1× bantuan update ringan tiap bulan untuk mengganti tulisan, harga produk, atau foto yang sudah ada.',
      'Bonus berlangganan 6 bulan beruntun: gratis 1× pembaruan tampilan spanduk promo di halaman depan.',
    ],
  },
  yearly: {
    label: 'Bayar Tahunan (Hemat 2 Bulan)',
    tagline: 'Untuk usaha yang ingin langsung beres setahun penuh dan lebih hemat.',
    quotaLabel: 'Jatah 2× update ringan per bulan',
    bullets: [
      'Gratis 2 bulan penuh—cukup bayar 10 bulan untuk aktif 12 bulan (hemat Rp350.000 di Kelola Web atau Rp600.000 di Kelola Sistem).',
      'Perpanjangan 1 nama domain standar (.com atau .id maksimal Rp250.000/tahun) tahun berikutnya sudah kami urus dan tanggung.',
      'Jatah update lebih lega 2× tiap bulan, ditambah 1× pengecekan tampilan HP, kerapian Google & penyegaran promo tahunan.',
      'Harga tetap aman dikunci selama 12 bulan penuh tanpa kena kenaikan tarif tahun berjalan.',
    ],
  },
} as const;

export const minorUpdateScope = {
  headline: 'Apa saja yang termasuk jatah 1× update ringan?',
  turnaround: 'Cukup kumpulkan perubahan dalam 1 pesan WhatsApp atau Email · kami kerjakan dalam 1–3 hari kerja · jatah bulan berjalan tidak bisa ditabung ke bulan berikutnya.',
  included: [
    'Ganti tulisan & info usaha: ubah hingga 3 bagian tulisan yang sudah ada (misalnya teks promo bulan ini, jam buka tutup, info libur, atau alamat cabang).',
    'Ubah harga atau daftar produk: perbarui hingga 5 harga atau keterangan produk yang sudah ada (atau tambah/tukar maksimal 2 produk baru di susunan yang sama selama batas paket masih cukup).',
    'Ganti foto: tukar hingga 3 foto siap pakai di tempat foto yang sudah ada (ukuran foto kami rapikan agar website tetap ringan saat dibuka).',
  ],
  excludedNote: 'Untuk paket Tahunan (2×/bulan), Anda bisa mengirim permintaan perubahan di 2 waktu berbeda dalam sebulan, dengan batas yang sama per permintaan.',
} as const;

export const scopeComparisonRows = [
  {
    category: 'Server, Keamanan & Cadangan Data',
    care: 'Hosting website tetap aktif, pengamanan HTTPS (gembok aman), pantauan error dasar, dan cadangan data rutin.',
    extra: 'Lonjakan pengunjung sangat tinggi yang butuh server khusus berskala besar atau layanan terpisah.',
  },
  {
    category: 'Perbaikan Error Teknis',
    care: 'Perbaikan langsung bila ada error atau fungsi bermasalah pada website buatan WUUS, termasuk pembaruan komponen pendukungnya.',
    extra: 'Gangguan akibat pengaturan domain/akun diubah sendiri atau oleh pihak luar tanpa koordinasi dengan WUUS.',
  },
  {
    category: 'Update Tampilan & Konten',
    care: 'Perubahan ringan sesuai jatah bulanan/tahunan (1× atau 2× per bulan): ganti teks, ubah harga/item, atau tukar foto yang sudah ada.',
    extra: 'Tambah halaman baru (mulai Rp250.000/halaman), rombak total desain tampilan, atau tambah bahasa asing.',
  },
  {
    category: 'Fitur & Tambahan Sistem',
    care: 'Menjaga alur kerja yang sudah disepakati dan tombol unduh data Excel (CSV) berjalan normal setiap hari.',
    extra: 'Tambah alur kerja baru, akun staf di atas 3 orang, pembayaran otomatis di dalam website, atau sambungan aplikasi berbayar lain.',
  },
] as const;

export const fairExitRules = {
  title: 'Kami kelola penuh, tapi usahanya tetap milik Anda.',
  items: [
    {
      label: 'Nama domain tetap atas nama Anda',
      detail: 'Alamat website (.com atau .id) didaftarkan memakai identitas usaha Anda sendiri. WUUS hanya membantu merawat teknisnya, bukan menahan hak milik Anda.',
    },
    {
      label: 'Jika telat bayar, web tidak langsung dimatikan',
      detail: 'Pengingat dikirim 7 hari sebelum jatuh tempo. Jika terlewat, website tetap menyala selama masa tenggang 14 hari kalender sebelum dinonaktifkan sementara, dan cadangan data disimpan hingga hari ke-45.',
    },
    {
      label: 'Bebas berhenti kapan saja & bawa datanya',
      detail: 'Setelah periode aktif berjalan selesai (kabari 7 hari sebelum jatuh tempo bulanan, atau di akhir tahun untuk tahunan), Anda berhak membawa nama domain beserta salinan file, gambar, dan data Excel (CSV) milik usaha Anda.',
    },
    {
      label: 'Tidak ada biaya kejutan di tengah jalan',
      detail: 'Bila Anda meminta halaman atau fitur baru di luar perawatan rutin, kami berikan rincian biaya dan lama pengerjaan tertulis dulu. Tidak dikerjakan sebelum Anda setuju.',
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
    `Halo WUUS, saya tertarik paket ${offer.name} (biaya buat ${rupiah(offer.price)}, sudah gratis Kelola Bulan ke-1)${cycleText ? ` dan rencana lanjut ${cycleText}` : ''}.\nJenis usaha:\nKota:\nYang ingin dibuat:`,
  )}`;
}

export function umkmGeneralInquiry() {
  return `${WA}?text=${encodeURIComponent(
    'Halo WUUS, saya ingin konsultasi Buat & Kelola Website usaha.\nJenis usaha:\nKota:\nKebutuhan utama:',
  )}`;
}
