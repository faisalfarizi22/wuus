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
    description: 'Website satu halaman untuk profil usaha, layanan, peta, dan kontak WhatsApp.',
    features: [
      '1 halaman dengan hingga 6 bagian, nyaman dibuka di ponsel',
      'Hingga 10 produk atau layanan, tombol WhatsApp, dan peta Google Maps',
      'Domain usaha, koneksi HTTPS, dan pengaturan dasar untuk pencarian Google',
      'Perawatan website pada bulan pertama',
      '1 kali revisi sebelum website tayang',
    ],
    revisionRounds: 1,
  },
  {
    id: 'tumbuh',
    name: 'Website Tumbuh',
    price: 1_750_000,
    managedClass: 'web',
    description: 'Website hingga lima halaman untuk katalog, galeri, tanya jawab, dan kontak.',
    features: [
      'Hingga 5 halaman, termasuk beranda, katalog, galeri, tanya jawab, dan kontak',
      'Hingga 20 produk atau layanan terhubung ke WhatsApp',
      'Domain usaha, koneksi HTTPS, dan pengaturan dasar untuk pencarian Google',
      'Perawatan website pada bulan pertama',
      '2 kali revisi sebelum website tayang',
    ],
    revisionRounds: 2,
  },
  {
    id: 'alur',
    name: 'Sistem Satu Alur',
    price: 3_500_000,
    managedClass: 'sistem',
    description: 'Website dengan sistem untuk mencatat dan memantau pesanan.',
    features: [
      '1 alur pencatatan pesanan dari masuk hingga selesai',
      'Hingga 3 akun staf dan unduh data dalam format CSV',
      'Uji coba bersama dan panduan singkat untuk tim',
      'Perawatan sistem dan data pada bulan pertama',
      '2 kali revisi sebelum sistem dipakai',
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
      'Hosting, koneksi HTTPS, dan pemantauan rutin',
      'Pencadangan rutin agar isi website bisa dipulihkan',
      'Perbaikan gangguan teknis pada website buatan WUUS. Kami menanggapi laporan dalam satu hari kerja.',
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
      'Seluruh cakupan Kelola Web',
      'Perawatan server dan penyimpanan data terpisah',
      'Pencadangan data pesanan dan unduh data dalam format CSV',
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
    label: 'Perawatan bulanan',
    tagline: 'Ringan di arus kas usaha dan tidak mengikat setahun.',
    quotaLabel: 'Jatah 1× update ringan / bulan',
    bullets: [
      'Bisa berhenti setelah periode berjalan. Beri tahu kami minimal tujuh hari sebelum tagihan berikutnya.',
      'Perawatan server, HTTPS, backup & perbaikan error tetap penuh.',
      'Satu pembaruan ringan per bulan untuk teks, harga, atau foto.',
      'Satu pembaruan spanduk promo setelah berlangganan enam bulan berturut-turut.',
    ],
  },
  yearly: {
    label: 'Perawatan tahunan',
    tagline: 'Lebih hemat, urusan domain tahun depan beres, harga terkunci.',
    quotaLabel: 'Jatah 2× update ringan / bulan',
    bullets: [
      'Hemat setara dua bulan, yaitu Rp350.000 untuk Kelola Web atau Rp600.000 untuk Kelola Sistem.',
      'Perpanjangan satu domain .com atau .id pada tahun kedua, hingga Rp250.000.',
      'Dua pembaruan ringan per bulan dan satu pengecekan tampilan serta promo per tahun.',
      'Tarif perawatan tetap selama 12 bulan.',
    ],
  },
} as const;

export const minorUpdateScope = {
  headline: 'Isi jatah 1× update ringan',
  turnaround: 'Kirim dalam 1 pesan WhatsApp/Email · beres 1–3 hari kerja · jatah tidak ditabung ke bulan depan.',
  included: [
    'Ubah tulisan di hingga 3 bagian, seperti jam buka atau alamat.',
    'Ubah harga atau informasi hingga 5 produk, atau tambah atau ganti hingga 2 produk dengan tata letak yang sama.',
    'Ganti hingga 3 foto yang sudah siap digunakan. Kami sesuaikan ukurannya.',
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
