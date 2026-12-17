import type { Metadata } from "next";
import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import s from "@/components/marketing/marketing.module.css";

export const metadata: Metadata = {
  title: "Syarat & Ketentuan Layanan Buat dan Kelola Website | WUUS",
  description: "Ketentuan layanan WUUS mengenai pembuatan, pemeliharaan, revisi, pembayaran, dan kepemilikan domain.",
  alternates: { canonical: "https://webuntukusaha.com/syarat-ketentuan" },
};

const sections = [
  [
    "1. Ruang lingkup layanan Buat & Kelola",
    "WUUS menyediakan jasa pembuatan sekaligus perawatan berkelanjutan website dan sistem usaha sederhana untuk UMKM Indonesia dari Jakarta, Indonesia. Setiap pekerjaan diawali rincian penawaran tertulis berisi identitas WUUS, pilihan paket pembuatan awal, pilihan paket kelola, informasi nama domain, perkiraan jadwal, aturan pembatalan, serta cara pembayaran sebelum Anda membayar uang muka (DP).",
  ],
  [
    "2. Biaya pembuatan dan pembayaran",
    "Biaya pembuatan dibayar satu kali. Harga dan batas Plus, Pro, dan Ultra tersedia pada halaman Rincian paket dan harga. Custom dan Enterprise mengikuti penawaran tertulis. Biaya domain dan layanan pihak ketiga ditagihkan terpisah kecuali tercantum dalam penawaran. Uang muka sebesar 50% dibayar sebelum pengerjaan dimulai. Pelunasan dibayar setelah hasil uji coba disetujui secara tertulis dan sebelum tayang resmi.",
  ],
  [
    "3. Pemeliharaan",
    "Pemeliharaan bulan pertama termasuk dalam biaya pembuatan Plus, Pro, dan Ultra. Setelah itu, Anda dapat memilih kelola bulanan atau membayar sekaligus untuk bulan ke-2 hingga ke-12 dengan biaya setara 10 bulan. Tarif kelola tahun pertama tersedia di halaman Rincian paket dan harga. Tarif tahunan berikutnya dicantumkan dalam penawaran perpanjangan. Untuk Custom dan Enterprise, biaya, cakupan, dan waktu mulai pemeliharaan mengikuti penawaran tertulis. Penawaran merinci kapasitas hosting, pencadangan data, pembaruan keamanan, dan dukungan teknis.",
  ],
  [
    "4. Revisi",
    "Satu putaran revisi adalah satu kumpulan masukan yang disampaikan sekaligus untuk desain, teks, atau fungsi yang sudah disepakati. Batas revisi dan estimasi pengerjaan tercantum pada rincian paket dan penawaran. Pekerjaan tambahan memerlukan estimasi biaya dan waktu tersendiri yang harus disetujui secara tertulis.",
  ],
  [
    "5. Pekerjaan di luar cakupan",
    "Paket standar tidak mencakup pembayaran otomatis, API berbayar, stok atau akuntansi, kebutuhan multi-cabang, aplikasi seluler native, migrasi data kompleks, pengisian konten melebihi batas, atau modul baru. Jika diperlukan, WUUS menjelaskan biaya, waktu pengerjaan, dan layanan pihak ketiga dalam penawaran tertulis.",
  ],
  [
    "6. Masa tenggang keterlambatan tagihan (14 & 45 hari)",
    "Kami mengirim pengingat sopan 7 hari sebelum tanggal jatuh tempo. Bila melewati tanggal tagihan, website Anda masih tetap menyala normal selama masa tenggang 14 hari kalender. Jika lewat 14 hari belum ada konfirmasi pembayaran, website dapat kami nonaktifkan sementara tanpa menghapus data Anda. Apabila sampai hari ke-45 tidak diperpanjang, layanan hosting dari WUUS dihentikan setelah kami kirimkan salinan cadangan data terakhir (selama seluruh tagihan pemakaian sebelumnya sudah lunas).",
  ],
  [
    "7. Hak milik nama domain & cara berhenti yang adil",
    "Nama domain usaha (.com/.id) didaftarkan atas nama atau data usaha Anda. Anda tetap pemilik penuh merek dan materi usaha Anda. Anda bebas berhenti menggunakan jasa kelola kapan pun setelah periode berjalan diselesaikan (beri tahu kami minimal tujuh hari sebelum jatuh tempo untuk layanan bulanan). WUUS akan menyerahkan penuh kendali nama domain beserta salinan file dan gambar website Anda (termasuk ekspor data sistem sesuai penawaran). Perawatan server dan layanan perbaikan error dari WUUS otomatis berhenti saat langganan dihentikan.",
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
        <p className={s.eyebrow}>Diperbarui 14 Desember 2026</p>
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
          <Link href="/paket">Rincian paket dan harga</Link> ·{" "}
          <Link href="/kebijakan-privasi">Kebijakan privasi</Link> ·{" "}
          <Link href="/inquiries">Ajukan konsultasi UMKM</Link>
        </p>
      </main>
    </MarketingShell>
  );
}
