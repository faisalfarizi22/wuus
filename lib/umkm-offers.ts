export type UmkmOffer = {
  id: string;
  name: string;
  subtitle: string;
  price: number | null;
  priceFrom?: boolean;
  monthlyPrice: number | null;
  monthlyFrom?: boolean;
  description: string;
  features: readonly string[];
  revisionRounds?: number;
  timeline?: string;
  monthOneIncluded?: boolean;
  action: string;
};

// Keep existing IDs for shared consultation links and historical records.
export const umkmOffers = [
  {
    id: 'mulai',
    name: 'Plus',
    subtitle: 'Website Profil Usaha',
    price: 1_199_000,
    monthlyPrice: 150_000,
    description: 'Untuk menampilkan profil, layanan, dan kontak usaha Anda.',
    features: ['Website satu halaman', 'Profil usaha, layanan, dan kontak', 'Hingga 10 produk atau layanan', 'Tombol WhatsApp', 'Tampilan responsif di ponsel dan komputer'],
    revisionRounds: 2,
    timeline: '3–5 hari kerja setelah materi lengkap dan desain disepakati',
    monthOneIncluded: true,
    action: 'Minta penawaran Plus',
  },
  {
    id: 'tumbuh',
    name: 'Pro',
    subtitle: 'Website Katalog dan Bisnis',
    price: 2_749_000,
    monthlyPrice: 200_000,
    description: 'Untuk usaha yang membutuhkan katalog dan halaman informasi tambahan.',
    features: ['Hingga 5 halaman website', 'Katalog hingga 30 produk', 'Informasi produk, layanan, dan kontak', 'Tombol WhatsApp dan formulir kontak', 'Tampilan responsif di ponsel dan komputer'],
    revisionRounds: 3,
    timeline: '7–14 hari kerja setelah materi lengkap dan desain disepakati',
    monthOneIncluded: true,
    action: 'Minta penawaran Pro',
  },
  {
    id: 'alur',
    name: 'Ultra',
    subtitle: 'Sistem Pengelolaan Pesanan',
    price: 6_999_000,
    monthlyPrice: 350_000,
    description: 'Untuk mencatat, mengelola, dan memantau pesanan dalam satu sistem.',
    features: ['Satu alur utama dari pesanan diterima hingga selesai', 'Dashboard admin dan pembaruan status pesanan', 'Hingga 3 akun staf', 'Panduan penggunaan dan uji coba sistem'],
    revisionRounds: 3,
    timeline: '14–30 hari kerja setelah kebutuhan disepakati',
    monthOneIncluded: true,
    action: 'Minta penawaran Ultra',
  },
  {
    id: 'custom',
    name: 'Custom',
    subtitle: 'Website dan Sistem Sesuai Kebutuhan',
    price: 9_999_000,
    priceFrom: true,
    monthlyPrice: null,
    description: 'Untuk kebutuhan di luar paket standar. Fitur, integrasi, jadwal, dan revisi dirinci dalam penawaran tertulis.',
    features: [],
    action: 'Minta penawaran Custom',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    subtitle: 'Sistem untuk Bisnis Berskala Besar',
    price: null,
    monthlyPrice: 500_000,
    monthlyFrom: true,
    description: 'Untuk kebutuhan multi-cabang, banyak pengguna, integrasi pihak ketiga, atau infrastruktur dan dukungan khusus.',
    features: [],
    action: 'Diskusikan kebutuhan Enterprise',
  },
] as const satisfies readonly UmkmOffer[];

export const offerExclusions = [
  'Pembayaran otomatis dan integrasi API berbayar',
  'Sistem stok atau akuntansi',
  'Pengelolaan banyak cabang dan aplikasi seluler native',
  'Migrasi data kompleks dan pengisian konten melebihi batas paket',
  'Fitur atau modul baru di luar penawaran',
] as const;

export const umkmConsultationPath = '/inquiries?jenis=solution';

const WA = 'https://wa.me/6281383521750';
export const rupiah = (amount: number) => `Rp${amount.toLocaleString('id-ID')}`;

export const firstYearCareMonths = { monthly: 11, annual: 10 } as const;
export const domainEstimate = { min: 160_000, max: 250_000 } as const;
export const domainPriceRange = `${rupiah(domainEstimate.min)}–${rupiah(domainEstimate.max)} per tahun`;

export function offerFirstYear(offer: UmkmOffer) {
  if (!offer.monthOneIncluded || offer.price === null || offer.monthlyPrice === null) return null;
  const annualCare = offer.monthlyPrice * firstYearCareMonths.annual;
  return {
    annualCare,
    withAnnual: offer.price + annualCare,
    withMonthly: offer.price + offer.monthlyPrice * firstYearCareMonths.monthly,
  };
}

export function offerBuildPrice(offer: UmkmOffer) {
  if (offer.price === null) return 'Hubungi kami untuk estimasi';
  return `${offer.priceFrom ? 'Mulai ' : ''}${rupiah(offer.price)}`;
}

export function umkmGeneralInquiry() {
  return `${WA}?text=${encodeURIComponent(
    'Halo WUUS, saya ingin membahas pembuatan website atau sistem untuk usaha saya.\nJenis usaha:\nKota:\nKebutuhan utama:',
  )}`;
}
