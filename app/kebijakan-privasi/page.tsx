import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = {
  title: "Informasi Privasi | WUUS",
  description:
    "Penjelasan mengenai data apa yang dicatat dari formulir konsultasi dan chat website WUUS serta bagaimana kami menjaganya.",
  alternates: { canonical: "https://webuntukusaha.com/kebijakan-privasi" },
};

const sections = [
  [
    "Siapa yang menangani permintaan Anda",
    "WUUS adalah jasa pembuatan dan perawatan website yang beroperasi dari Jakarta, Indonesia. Bila Anda punya pertanyaan seputar data atau pemberitahuan ini, silakan hubungi hallo@webuntukusaha.com.",
  ],
  [
    "Informasi apa yang Anda kirimkan",
    "Pada formulir kontak, kami mencatat nama, kontak pilihan Anda (email atau WhatsApp) dan informasi yang Anda kirim sesuai jenis permintaan. Informasi itu dapat berupa nama usaha, pilihan paket, kebutuhan, atau pertanyaan. Formulir peninjauan website hospitality juga meminta tautan usaha dan email. Kami mencatat waktu pengiriman dan persetujuan Anda. Di chat website, kami menyimpan isi percakapan dan status balasannya agar obrolan dapat dilanjutkan. Hindari mengirim kata sandi, PIN, nomor kartu pembayaran, atau dokumen pribadi seperti KTP dan NPWP.",
  ],
  [
    "Bagaimana pesan dijaga & layanan yang membantu",
    "Website WUUS berjalan memakai layanan Vercel untuk hosting dan statistik kunjungan umum, Supabase untuk menyimpan formulir konsultasi serta riwayat chat secara aman, dan Resend untuk mengirim notifikasi email ke pengelola saat ada pesan masuk. Di browser Anda, chat menyimpan penanda sementara hingga 7 hari agar percakapan tidak hilang saat Anda membuka halaman ini lagi. Kami juga mencatat penanda teknis singkat untuk mencegah pengiriman spam berulang.",
  ],
  [
    "Lokasi penyimpanan data",
    "Tim WUUS membalas dan memproses permintaan dari Indonesia. Server penyedia layanan seperti Vercel dan Supabase dapat berada di luar negeri. Jika Anda membutuhkan penjelasan teknis tambahan terkait proyek Anda, silakan hubungi kami lewat email.",
  ],
  [
    "Berapa lama data disimpan & hak Anda",
    "Data konsultasi atau percakapan yang sudah tidak aktif lebih dari 90 hari kami periksa secara berkala untuk dihapus. Data klien yang sudah berjalan dan catatan tagihan resmi tetap disimpan sesuai kebutuhan operasional dan pembukuan. Kapan pun Anda berhak meminta salinan data Anda, meminta perbaikan, atau meminta pesan Anda dihapus melalui email hallo@webuntukusaha.com.",
  ],
  [
    "Contoh website & bantuan AI saat menjawab chat",
    "Semua contoh desain di halaman utama memakai nama usaha, daftar harga, dan gambar buatan untuk ilustrasi saja—bukan proyek klien nyata dan tidak memproses transaksi sungguhan. Untuk membantu menyiapkan draf balasan pada kolom chat, tim WUUS terkadang dibantu asisten AI saat sesi kerja sedang aktif, tetapi tidak ada janji balasan otomatis 24 jam penuh. Data chat pelanggan tidak pernah dipakai untuk bahan promosi.",
  ],
];

export default function PrivacyPage() {
  return (
    <MarketingShell language="id">
      <main id="main" className={`${s.container} ${s.legal}`}>
        <p className={s.eyebrow}>Diperbarui 12 Desember 2026</p>
        <h1>Informasi privasi</h1>
        <div className="mt-10 space-y-8">
          {sections.map(([title, content]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p className="mt-3">{content}</p>
            </section>
          ))}
        </div>
        <p className="mt-10">
          <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan layanan</Link> ·{" "}
          <Link href="/inquiries">Formulir konsultasi</Link>
        </p>
      </main>
    </MarketingShell>
  );
}
