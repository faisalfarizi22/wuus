import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Layanan Buat dan Kelola Website | WUUS",
  description:
    "Ketentuan resmi layanan Buat & Kelola Website UMKM WUUS: biaya pembuatan awal, paket Kelola Bulanan dan Tahunan, jatah update ringan, perbaikan error vs tambah fitur, masa tenggang 14/45 hari, dan kepemilikan domain.",
  alternates: { canonical: "https://webuntukusaha.com/syarat-ketentuan" },
};

const sections = [
  [
    "1. Ruang lingkup layanan Buat & Kelola",
    "WUUS menyediakan jasa pembuatan sekaligus perawatan berkelanjutan website dan sistem usaha sederhana untuk UMKM Indonesia dari Jakarta, Indonesia. Setiap pekerjaan diawali rincian penawaran tertulis berisi identitas WUUS, pilihan paket pembuatan awal, pilihan paket kelola, informasi nama domain, perkiraan jadwal, aturan pembatalan, serta cara pembayaran sebelum Anda membayar uang muka (DP).",
  ],
  [
    "2. Biaya pembuatan di awal & cara pembayaran",
    "Biaya pembuatan awal sekali bayar meliputi Website Mulai Rp750.000 (1 halaman maks. 6 bagian, maks. 10 produk, 1 kali revisi), Website Tumbuh Rp1.750.000 (maks. 5 halaman & 20 produk, 2 kali revisi), dan Sistem Satu Alur Rp3.500.000 (1 alur kerja utama, maks. 3 akun staf, unduh data Excel/CSV, uji coba bersama, 2 kali revisi). Batas maksimal biaya wajib awal tahun pertama UMKM dijaga agar tidak melewati Rp4.750.000. Skema pembayaran awal adalah uang muka (DP) 50% sebelum pengerjaan dimulai dan pelunasan 50% setelah hasil uji coba (preview) disetujui tertulis oleh Anda sebelum tayang resmi. Semua paket pembuatan ini sudah termasuk gratis layanan kelola pada bulan ke-1.",
  ],
  [
    "3. Pilihan paket perawatan rutin (Bulanan vs Tahunan)",
    "Mulai bulan ke-2 (atau dibayar sekaligus di muka jika memilih tahunan), Anda dapat memilih skema perawatan: Kelola Web (untuk Website Mulai & Tumbuh) Rp175.000/bulan atau Rp1.750.000/tahun; Kelola Sistem (untuk Sistem Satu Alur) Rp300.000/bulan atau Rp3.000.000/tahun. Paket Bulanan cocok untuk menjaga arus kas bulanan tanpa ikatan panjang (boleh berhenti kapan saja asal memberi tahu minimal 7 hari sebelum tanggal tagihan), sudah mencakup jatah 1× update ringan/bulan dan hadiah 1× pembaruan spanduk promo setelah aktif lancar 6 bulan berturut-turut. Paket Tahunan hemat setara 2 bulan penuh, sudah termasuk perpanjangan 1 nama domain standar (.com/.id maks. Rp250.000/tahun) di tahun berikutnya, jatah 2× update ringan/bulan, 1× pengecekan tampilan HP, Google & spanduk promo tahunan, serta menjaga tarif tetap sama selama 12 bulan.",
  ],
  [
    "4. Rincian jatah 1× update ringan per bulan",
    "Satu (1×) permintaan update ringan dikirim terpusat dalam 1 pesan WhatsApp atau Email dan diselesaikan dalam 1–3 hari kerja. Dalam 1 permintaan Anda dapat menggabungkan maksimal: (a) perubahan tulisan & informasi usaha hingga 3 bagian teks yang sudah ada, (b) pembaruan harga atau status hingga 5 produk/layanan yang sudah ada (atau tambah/tukar maksimal 2 produk baru pada susunan yang sama selama batas paket masih cukup), serta (c) penggantian maksimal 3 foto siap pakai di slot foto yang ada. Jatah kuota berlaku pada bulan berjalan dan tidak dapat ditabung ke bulan berikutnya. Paket Tahunan (2×/bulan) memungkinkan 2 kali pengiriman permintaan terpisah dalam sebulan dengan batas yang sama per permintaan.",
  ],
  [
    "5. Mana perbaikan error gratis & mana tambah fitur berbayar",
    "Selama langganan kelola aktif, seluruh perawatan hosting terkelola, keamanan website (HTTPS/gembok aman), penyimpanan cadangan rutin, serta perbaikan bila ada kendala fungsi/error pada website buatan WUUS ditanggung penuh tanpa biaya tambahan (target balasan maksimal 1 hari kerja). Sebaliknya, penambahan halaman baru (mulai Rp250.000/halaman), perubahan desain menyeluruh, pembuatan teks/foto dari nol, pemasangan sistem pembayaran otomatis di dalam web atau WhatsApp API resmi berbayar, penambahan bahasa asing, akun staf di atas 3 orang, serta kerusakan karena pengaturan domain/akun diubah pihak lain tanpa koordinasi dengan WUUS dikerjakan lewat penawaran terpisah yang harus Anda setujui tertulis lebih dahulu.",
  ],
  [
    "6. Masa tenggang keterlambatan tagihan (14 & 45 hari)",
    "Kami mengirim pengingat sopan 7 hari sebelum tanggal jatuh tempo. Bila melewati tanggal tagihan, website Anda masih tetap menyala normal selama masa tenggang 14 hari kalender. Jika lewat 14 hari belum ada konfirmasi pembayaran, website dapat kami nonaktifkan sementara tanpa menghapus data Anda. Apabila sampai hari ke-45 tidak diperpanjang, layanan hosting dari WUUS dihentikan setelah kami kirimkan salinan cadangan data terakhir (selama seluruh tagihan pemakaian sebelumnya sudah lunas).",
  ],
  [
    "7. Hak milik nama domain & cara berhenti yang adil",
    "Nama domain usaha (.com/.id) didaftarkan atas nama atau data usaha Anda. Anda tetap pemilik penuh merek dan materi usaha Anda. Anda bebas berhenti menggunakan jasa kelola kapan pun setelah periode berjalan diselesaikan (kabari 7 hari sebelum jatuh tempo untuk bulanan, atau di akhir masa 12 bulan untuk tahunan). WUUS akan menyerahkan penuh kendali nama domain beserta salinan file dan gambar website Anda (termasuk file data Excel/CSV untuk paket Sistem Satu Alur). Perawatan server dan layanan perbaikan error dari WUUS otomatis berhenti saat langganan dihentikan.",
  ],
  [
    "8. Pembatalan proyek awal, keaslian materi & batas hasil usaha",
    "Jika proyek pembuatan dibatalkan tertulis sebelum website selesai ditayangkan, biaya dihitung sebanding dengan bagian pekerjaan yang sudah dikerjakan ditambah biaya domain atau layanan pihak ketiga yang sudah terlanjur dibayar dan tidak dapat ditarik kembali; sisa uang muka akan dikembalikan maksimal dalam 10 hari kerja. Anda menjamin seluruh foto, logo, dan teks usaha yang diberikan sah untuk dipakai. WUUS menyiapkan pengaturan dasar agar website mudah dibaca Google, tetapi tidak menjanjikan peringkat halaman 1 Google maupun jaminan jumlah pembeli. Penayangan hasil proyek sebagai contoh portofolio hanya dilakukan setelah mendapat izin tertulis dari Anda. Untuk pertanyaan silakan hubungi hallo@webuntukusaha.com.",
  ],
];

export default function TermsPage() {
  return (
    <MarketingShell language="id">
      <main id="main" className={`${s.container} ${s.legal}`}>
        <p className={s.eyebrow}>Diperbarui 12 Desember 2026</p>
        <h1>Syarat &amp; Ketentuan Layanan Buat dan Kelola</h1>
        <div className="mt-10 space-y-8">
          {sections.map(([title, content]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p className="mt-3">{content}</p>
            </section>
          ))}
        </div>
        <p className="mt-10">
          <Link href="/kebijakan-privasi">Kebijakan privasi</Link> ·{" "}
          <Link href="/inquiries">Ajukan konsultasi UMKM</Link>
        </p>
      </main>
    </MarketingShell>
  );
}
