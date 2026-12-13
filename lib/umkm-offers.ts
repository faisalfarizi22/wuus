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
    description: 'Landing page ringkas untuk profil usaha, daftar layanan, peta, dan tombol WhatsApp.',
    features: [
      '1 halaman rapi (maks. 6 bagian) ramah HP',
      'Maks. 10 produk/layanan + WA & Google Maps',
      'Domain usaha, gembok HTTPS & dasar SEO',
      'Gratis Kelola Web Bulan ke-1',
      '1× revisi sebelum website tayang',
    ],
    revisionRounds: 1,
  },
  {
    id: 'tumbuh',
    name: 'Website Tumbuh',
    price: 1_750_000,
    managedClass: 'web',
    description: 'Website multi-halaman untuk katalog produk, galeri foto, FAQ, dan kontak lengkap.',
    features: [
      'Hingga 5 halaman (beranda, katalog, galeri, FAQ & kontak)',
      'Maks. 20 produk/layanan terhubung ke WhatsApp',
      'Domain usaha, gembok HTTPS & dasar SEO',
      'Gratis Kelola Web Bulan ke-1',
      '2× revisi sebelum website tayang',
    ],
    revisionRounds: 2,
  },
  {
    id: 'alur',
    name: 'Sistem Satu Alur',
    price: 3_500_000,
    managedClass: 'sistem',
    description: 'Website plus 1 alur pencatatan pesanan internal agar order tidak tercecer di chat.',
    features: [
      '1 alur pesanan inti (masuk → proses → selesai)',
      'Maks. 3 akun staf + unduh data Excel (CSV)',
      'Uji coba bareng & panduan singkat tim',
      'Gratis Kelola Sistem Bulan ke-1 (termasuk database)',
      '2× revisi sebelum sistem dipakai',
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
    summary: 'Hosting aktif, keamanan HTTPS, backup rutin, dan perbaikan error tanpa repot urus teknis.',
    coreCare: [
      'Hosting terkelola, keamanan HTTPS & pemantauan rutin',
      'Cadangan (backup) isi website berkala agar mudah dipulihkan',
      'Perbaikan error teknis pada web WUUS (respon maks. 1 hari kerja)',
    ],
  },
  {
    id: 'sistem',
    name: 'Kelola Sistem',
    forPackages: 'Untuk Sistem Satu Alur',
    monthlyPrice: 300_000,
    yearlyPrice: 3_000_000,
    yearlySavings: 600_000,
    summary: 'Seluruh manfaat Kelola Web ditambah penjagaan server database dan ekspor laporan CSV.',
    coreCare: [
      'Semua cakupan Kelola Web (hosting, HTTPS & perbaikan error)',
      'Perawatan server & penyimpanan data (database) terpisah',
      'Backup data pesanan rutin & jaminan ekspor Excel (CSV)',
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
    tagline: 'Ringan di arus kas usaha dan tidak mengikat setahun.',
    quotaLabel: 'Jatah 1× update ringan / bulan',
    bullets: [
      'Bebas berhenti kapan saja setelah bulan berjalan (kabari min. H-7).',
      'Perawatan server, HTTPS, backup & perbaikan error tetap penuh.',
      'Jatah 1× update ringan/bulan untuk teks, harga produk, atau foto.',
      'Bonus bulan ke-6 beruntun: 1× penyegaran spanduk promo depan.',
    ],
  },
  yearly: {
    label: 'Bayar Tahunan (Hemat 2 Bulan)',
    tagline: 'Lebih hemat, urusan domain tahun depan beres, harga terkunci.',
    quotaLabel: 'Jatah 2× update ringan / bulan',
    bullets: [
      'Gratis 2 bulan penuh (hemat Rp350rb Web / Rp600rb Sistem).',
      'Gratis perpanjang 1 domain (.com/.id maks. Rp250rb/thn) di tahun ke-2.',
      'Jatah 2× update ringan/bulan + 1× cek tampilan & promo tahunan.',
      'Harga kelola terkunci tetap selama 12 bulan berjalan.',
    ],
  },
} as const;

export const minorUpdateScope = {
  headline: 'Isi jatah 1× update ringan',
  turnaround: 'Kirim dalam 1 pesan WhatsApp/Email · beres 1–3 hari kerja · jatah tidak ditabung ke bulan depan.',
  included: [
    'Teks: ubah maks. 3 bagian (promo, jam buka, info libur, atau alamat).',
    'Produk: ubah maks. 5 harga/info (atau tambah/tukar maks. 2 item di tata letak sama).',
    'Foto: tukar maks. 3 foto siap pakai (ukuran foto otomatis kami rapikan).',
  ],
  excludedNote: 'Paket Tahunan mendapat 2× jatah per bulan (boleh kirim di 2 waktu terpisah dalam sebulan).',
} as const;

export const scopeComparisonRows = [
  {
    category: 'Server & Keamanan',
    care: 'Hosting aktif, gembok HTTPS, pantauan dasar & backup rutin.',
    extra: 'Kebutuhan server khusus untuk lonjakan pengunjung sangat tinggi.',
  },
  {
    category: 'Perbaikan Error',
    care: 'Semua error pada kode buatan WUUS dibereskan gratis (<1 hari kerja).',
    extra: 'Gangguan akibat pengaturan domain/akun diubah pihak luar.',
  },
  {
    category: 'Update Tampilan',
    care: 'Sesuai jatah (1×/2× sebulan): ganti teks, harga/item, atau foto.',
    extra: 'Tambah halaman baru (mulai Rp250rb/hal), rombak total desain, atau multi-bahasa.',
  },
  {
    category: 'Alur & Fitur Sistem',
    care: 'Menjaga alur pesanan berjalan lancar beserta ekspor Excel (CSV).',
    extra: 'Alur kerja baru, akun staf di atas 3, bayar otomatis di web, atau integrasi berbayar.',
  },
] as const;

export const fairExitRules = {
  title: 'Kami kelola penuh, tapi usaha tetap milik Anda.',
  items: [
    {
      label: 'Domain atas nama usaha Anda',
      detail: 'Alamat .com/.id didaftarkan memakai data usaha Anda sendiri, tidak pernah kami tahan.',
    },
    {
      label: 'Masa tenggang 14 hari jika telat',
      detail: 'Diingatkan H-7; web tetap menyala 14 hari jika telat dan cadangan disimpan s.d. hari ke-45.',
    },
    {
      label: 'Bebas berhenti & bawa data',
      detail: 'Kabari H-7 (bulanan) atau akhir tahun (tahunan), lalu bawa domain, salinan file & CSV.',
    },
    {
      label: 'Tanpa biaya kejutan',
      detail: 'Halaman atau fitur baru selalu dihitung tertulis dan baru dikerjakan setelah Anda setuju.',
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
