import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Layanan Buat dan Kelola Website | WUUS",
  description:
    "Ketentuan resmi layanan Buat & Kelola Website UMKM WUUS: biaya buat awal, paket Kelola Bulanan dan Tahunan, kuota update ringan, bug vs tambah fitur, grace period 14/45 hari, dan kepemilikan domain.",
  alternates: { canonical: "https://webuntukusaha.com/syarat-ketentuan" },
};

const sections = [
  [
    "1. Ruang lingkup layanan Buat & Kelola",
    "WUUS menyediakan jasa pembuatan sekaligus pengelolaan berkelanjutan website dan sistem usaha sederhana untuk UMKM Indonesia dari Jakarta, Indonesia. Setiap proyek diawali penawaran tertulis berisi identitas penyedia jasa, paket pembuatan awal, paket kelola pilihan, rincian domain, jadwal pengerjaan, pembatalan, serta instruksi pembayaran sebelum uang muka dibayar.",
  ],
  [
    "2. Biaya pembuatan awal & pembayaran",
    "Biaya pembuatan awal sekali bayar meliputi Website Mulai Rp750.000 (1 halaman maks. 6 bagian, maks. 10 produk, 1 tahap revisi), Website Tumbuh Rp1.750.000 (maks. 5 halaman & 20 produk, 2 tahap revisi), dan Sistem Satu Alur Rp3.500.000 (1 alur kerja prioritas, maks. 3 akun staf, ekspor CSV, UAT, 2 tahap revisi). Total biaya wajib awal tahun ke-1 UMKM dibatasi maksimal Rp4.750.000. Skema pembayaran pembuatan adalah DP 50% sebelum pengerjaan dan pelunasan 50% setelah pratinjau disetujui tertulis sebelum tayang produksi. Semua biaya pembuatan sudah mencakup Layanan Kelola Bulan ke-1.",
  ],
  [
    "3. Paket Kelola Berkelanjutan (Bulanan vs Tahunan)",
    "Mulai Bulan ke-2 (atau dibayar sekaligus di muka untuk tahunan), klien memilih siklus kelola: Kelola Web (untuk Mulai & Tumbuh) Rp175.000/bulan atau Rp1.750.000/tahun; Kelola Sistem (untuk Sistem Satu Alur) Rp300.000/bulan atau Rp3.000.000/tahun. Pembayaran Bulanan memberi fleksibilitas tanpa kontrak panjang (berhenti cukup pemberitahuan H-7), kuota 1× update ringan/bulan, dan bonus 1× penyegaran banner promo setelah aktif lancar 6 bulan berturut-turut. Pembayaran Tahunan menghemat biaya setara 2 bulan penuh, mencakup perpanjangan 1 domain standar (.com/.id maks. Rp250.000/tahun) tahun berikutnya, kuota 2× update ringan/bulan, 1× audit mobile/SEO & penyegaran tahunan, dan mengunci tarif selama 12 bulan.",
  ],
  [
    "4. Rincian pasti kuota 1× update ringan/bulan",
    "Satu (1×) permintaan update ringan dikirim terpusat dalam 1 daftar pesan WhatsApp/Email dan diselesaikan dalam 1–3 hari kerja. Cakupan per permintaan mencakup maksimal gabungan: (a) pembaruan teks & informasi usaha hingga 3 blok teks eksisting, (b) perubahan harga/ketersediaan hingga 5 item eksisting (atau tambah/ganti maksimal 2 item baru pada tata letak kartu yang sama selama batas paket mencukupi), dan (c) penggantian maksimal 3 foto siap pakai pada slot gambar eksisting. Kuota bulan berjalan tidak diakumulasikan ke bulan berikutnya. Paket Tahunan (2×/bulan) memungkinkan 2 momen permintaan terpisah per bulan dengan batas item yang sama per permintaan.",
  ],
  [
    "5. Perbedaan perbaikan bug (gratis kelola) vs tambah fitur (berbayar)",
    "Selama langganan kelola aktif, seluruh perawatan server terkelola, SSL/HTTPS, backup berkala, serta perbaikan kesalahan fungsi (bug) dari kode yang dibangun WUUS ditanggung penuh tanpa biaya tambahan dengan target respons maksimal 1 hari kerja. Sebaliknya, penambahan halaman baru (mulai Rp250.000/halaman), perombakan tata letak desain (redesign), pembuatan materi copywriting/foto dari nol, integrasi payment gateway atau WhatsApp API resmi berbayar, penambahan bahasa asing, akun staf di atas 3, maupun perbaikan kerusakan akibat pihak ketiga mengubah DNS/akun tanpa koordinasi WUUS tidak termasuk paket kelola dan dikerjakan setelah penawaran Change Request disetujui tertulis.",
  ],
  [
    "6. Masa tenggang (Grace Period) & penghentian sementara",
    "Pengingat perpanjangan dikirim H-7 sebelum jatuh tempo. Apabila melewati tanggal tagih, klien mendapat masa tenggang 14 hari kalender di mana website tetap aktif normal. Lewat 14 hari tanpa konfirmasi, website dapat dialihkan ke status jeda sementara (suspend) tanpa menghapus data usaha. Lewat 45 hari kalender tidak diperpanjang, layanan hosting WUUS dihentikan setelah WUUS mengirim arsip cadangan terakhir jika seluruh tagihan terpakai telah lunas.",
  ],
  [
    "7. Kepemilikan domain & hak berhenti adil (Fair Exit)",
    "Domain usaha (.com/.id) selalu didaftarkan atas nama atau identitas hak usaha klien. Klien tetap pemilik penuh merek dan materi usahanya. Anda berhak menghentikan langganan kelola setelah menyelesaikan kewajiban periode berjalan (konfirmasi H-7 untuk bulanan atau akhir kontrak 12 bulan untuk tahunan). WUUS akan menyerahkan akses kendali domain serta ekspor file statis, aset konten, dan ekspor data CSV (untuk Sistem Satu Alur). Dukungan bug & perawatan server WUUS otomatis berakhir saat langganan berhenti.",
  ],
  [
    "8. Pembatalan proyek awal, materi & batas hasil bisnis",
    "Jika proyek pembuatan dibatalkan tertulis sebelum peluncuran, biaya dihitung proporsional atas pekerjaan yang telah dikerjakan ditambah biaya domain/pihak ketiga yang sudah terlanjur dibayar dan tidak dapat dikembalikan; selisih sisa DP dikembalikan maksimal dalam 10 hari kerja. Klien menjamin seluruh foto, logo, dan teks usaha yang diserahkan sah digunakan. WUUS menyiapkan SEO teknis dasar, namun tidak menjanjikan peringkat halaman 1 Google, trafik, atau jaminan angka penjualan. Penampilan hasil sebagai studi kasus hanya dilakukan setelah izin tertulis terpisah dari klien. Pertanyaan lebih lanjut hubungi hallo@webuntukusaha.com.",
  ],
];

export default function TermsPage() {
  return (
    <MarketingShell language="id">
      <main id="main" className={`${s.container} ${s.legal}`}>
        <p className={s.eyebrow}>Diperbarui 10 Desember 2026</p>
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
