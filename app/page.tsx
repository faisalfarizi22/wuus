import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Check, FileCheck2, KeyRound, LayoutTemplate, MonitorCheck, ShieldCheck, Wrench } from "lucide-react";
import { MarketingShell, StudioAvatar } from "@/components/marketing/shell";
import { KineticGallery } from "@/components/marketing/kinetic-gallery";
import { SalesHero } from "@/components/marketing/sales-hero";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";
import { fairExitRules, scopeComparisonRows } from "@/lib/umkm-offers";
import a from "@/components/marketing/studio-audit.module.css";

const title = "Jasa Buat & Kelola Website UMKM Mulai Rp750 Ribu | WUUS";
const description = "Website usaha dibuatkan mulai Rp750 ribu dan dirawat setiap bulan atau tahun: server, SSL, backup, perbaikan bug, serta update ringan berkala untuk UMKM Indonesia.";
const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "WUUS — Jasa Buat & Kelola Website Usaha untuk UMKM Indonesia" };
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title: "Buat & Kelola Website UMKM | WUUS", description, locale: "id_ID", images: [socialImage] },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

const steps = [
  ["Bahas kebutuhan", "Ceritakan jenis usaha, kota, dan target Anda. Pilih paket pembuatan dan apakah ingin lanjut Kelola Bulanan atau Tahunan."],
  ["Setujui penawaran & DP 50%", "Anda menerima rincian tertulis cakupan halaman, fitur, domain atas nama Anda, jadwal, serta batas perawatan vs tambah fitur sebelum membayar DP."],
  ["Periksa pratinjau & pelunasan", "Coba tampilan ponsel dan desktop lewat tautan pratinjau, sampaikan masukan pada ronde revisi, lalu lunasi setelah cocok."],
  ["Tayang & dirawat berkala", "Website aktif dengan HTTPS/SSL serta Kelola Bulan ke-1 otomatis berjalan. Setelahnya, server, backup, bug & update ringan Anda tetap kami jaga."],
];

const questions = [
  ["Apa bedanya biaya buat awal dengan biaya kelola bulanan atau tahunan?", "Biaya buat awal (Mulai Rp750.000, Tumbuh Rp1.750.000, atau Sistem Satu Alur Rp3.500.000) dibayar sekali di awal dan sudah termasuk Layanan Kelola Bulan ke-1. Mulai bulan ke-2 (atau langsung bayar tahunan di muka), Anda memilih paket Kelola Web (Rp175.000/bln atau Rp1.750.000/thn) atau Kelola Sistem (Rp300.000/bln atau Rp3.000.000/thn) untuk server, SSL, backup, perbaikan bug, dan kuota update ringan."],
  ["Apa keuntungan memilih bayar bulanan vs bayar tahunan?", "Keduanya menguntungkan sesuai arus kas usaha Anda. Bulanan ringan di kas, tanpa ikatan panjang (bisa berhenti cukup kabari H-7), sudah mencakup perbaikan bug, 1× update ringan/bln, serta bonus penyegaran banner promo setelah 6 bulan aktif berturut-turut. Tahunan memberi hemat 2 bulan penuh, gratis perpanjangan 1 domain standar (.com/.id maks. Rp250rb/thn) mulai tahun berikutnya, kuota update 2×/bln, kunci tarif 12 bulan, serta 1× audit & penyegaran tahunan."],
  ["Apa saja rincian cakupan 1× update ringan per bulan?", "Setiap 1× permintaan update ringan dikirim terpusat dalam 1 daftar pesan (selesai 1–3 hari kerja) dan mencakup hingga gabungan 3 blok teks eksisting, pembaruan harga/status hingga 5 item (atau tambah/ganti maks. 2 item dalam tata letak sama), dan ganti hingga 3 foto siap pakai. Kuota berlaku per bulan kalender dan tidak menumpuk ke bulan berikutnya."],
  ["Kapan perbaikan ditanggung gratis dan kapan masuk tambah biaya?", "Semua kesalahan fungsi (bug) pada website atau sistem buatan WUUS, gangguan SSL, dan perawatan server rutin ditanggung penuh tanpa biaya tambahan selama langganan kelola aktif. Penambahan halaman baru (mulai Rp250.000/halaman), ubah layout menyeluruh, atau penambahan alur/fitur baru masuk penawaran tambahan (Change Request) tertulis yang disetujui lebih dahulu."],
  ["Apakah domain tetap milik usaha saya?", "Ya. Domain (.com / .id) selalu didaftarkan memakai identitas usaha Anda. WUUS mengelola sisi teknis agar Anda terima beres tanpa menyandera hak milik alamat website Anda."],
  ["Apa yang terjadi kalau suatu saat saya ingin berhenti berlangganan kelola?", "Anda bebas berhenti kapan saja setelah menyelesaikan periode aktif yang sudah berjalan (kabari H-7 sebelum jatuh tempo bulanan, atau setelah masa 12 bulan tahunan berakhir). WUUS menyerahkan akses kendali domain beserta ekspor file statis/konten (+ ekspor CSV data bila memakai Sistem Satu Alur)."],
  ["Bagaimana kalau pembayaran kelola sedang terlambat?", "Kami mengirim pengingat sopan pada H-7 sebelum jatuh tempo. Jika terlambat, website tetap aktif dalam masa tenggang 14 hari kalender. Lewat 14 hari tanpa konfirmasi, website masuk jeda sementara tanpa langsung menghapus data, dan arsip cadangan disimpan hingga hari ke-45 sebelum layanan dihentikan."],
  ["Apakah melayani usaha di luar Jawa?", "Ya. WUUS berbasis di Jakarta dan melayani pembuatan serta pengelolaan website UMKM seluruh Indonesia secara jarak jauh dengan jadwal respons maksimal 1 hari kerja di hari kerja."],
  ["Bagaimana jika usaha saya belum perlu sistem khusus Rp3,5 juta?", "Kami akan mengarahkan secara jujur. Jika masalah usaha Anda cukup selesai dengan Website Mulai/Tumbuh atau alat gratis siap pakai seperti SI APIK Bank Indonesia, itu yang kami rekomendasikan—bukan memaksakan sistem khusus."],
  ["Apakah website dijamin langsung masuk peringkat 1 Google?", "Paket kami mencakup pengaturan SEO teknis dasar agar halaman bersih dan mudah dibaca mesin pencari. Peringkat pencarian dan omzet dipengaruhi pasar serta konten, sehingga WUUS tidak pernah menjanjikan peringkat 1 atau jaminan angka penjualan."],
];

const services = [
  {
    title: "Dibangunkan sesuai usaha Anda",
    text: "Pilih Website Mulai (1 halaman), Website Tumbuh (katalog s.d. 5 halaman), atau Sistem Satu Alur. Dirancang rapi untuk ponsel & langsung termasuk Kelola Bulan ke-1.",
    href: "#pricing",
    action: "Lihat paket pembuatan",
    Icon: LayoutTemplate,
  },
  {
    title: "Dirawat & dijaga terus berjalan",
    text: "Kami merawat server, menjaga SSL/HTTPS, mencadangkan file secara rutin, memperbaiki bug dari kode kami, dan membantu update teks/harga/foto berkala.",
    href: "#pricing",
    action: "Bandingkan Bulanan vs Tahunan",
    Icon: ShieldCheck,
  },
  {
    title: "Siap ditambah fitur kapan saja",
    text: "Saat usaha berkembang dan butuh halaman baru atau alur kerja tambahan, Anda tinggal ajukan Change Request dengan biaya serta estimasi tertulis di muka.",
    href: "#scope",
    action: "Lihat batas Kelola vs Tambah Fitur",
    Icon: Wrench,
  },
];

export default function Home() {
  return <MarketingShell language="id" experience>
    <main id="main" className={a.page}>
      <SalesHero language="id" />

      <section id="services" className={a.services} aria-labelledby="services-title">
        <div className={a.serviceHead}>
          <div><h2 id="services-title">Tidak sekadar dibuat,<br />lalu dilepas sendirian.</h2><p>Anda punya usaha yang harus dijalankan tiap hari. Biarkan WUUS yang mengurus bangunan website sekaligus perawatan teknisnya.</p></div>
          <div className={a.serviceDiagram} aria-hidden="true"><span>Buat di awal</span><div><i>Server &amp; SSL</i><i>Jaga Bug</i><i>Update Ringan</i></div><span>Dirawat berkelanjutan</span></div>
        </div>
        <div className={a.serviceRows}>{services.map(({ title: serviceTitle, text, href, action, Icon }) => <article key={serviceTitle}><Icon className={a.serviceIcon} aria-hidden="true" /><h3>{serviceTitle}</h3><p>{text}</p><a href={href}>{action}<ArrowUpRight size={17} aria-hidden="true" /></a></article>)}</div>
      </section>

      <UmkmPricing />

      <section id="scope" className={a.scopeSection} aria-labelledby="scope-title">
        <div className={a.scopeHead}>
          <h2 id="scope-title">Batas yang jelas.<br />Mana dirawat, mana tambah fitur.</h2>
          <p>Agar kerja sama jangka panjang tetap sehat dan jujur bagi kedua pihak, berikut pembedaan resmi antara layanan dalam paket Kelola dan penambahan fitur berbayar.</p>
        </div>
        <div className={a.scopeTableWrap}>
          <table className={a.scopeTable}>
            <caption className="sr-only">Perbandingan cakupan paket Kelola WUUS dengan pekerjaan tambah fitur terpisah</caption>
            <thead>
              <tr>
                <th scope="col">Kategori</th>
                <th scope="col">Termasuk Paket Kelola (Tanpa Biaya Tambahan)</th>
                <th scope="col">Tambah Biaya Terpisah (Penawaran Tertulis Lebih Dulu)</th>
              </tr>
            </thead>
            <tbody>
              {scopeComparisonRows.map((row) => (
                <tr key={row.category}>
                  <th scope="row">{row.category}</th>
                  <td>{row.care}</td>
                  <td>{row.extra}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className={a.scopeNote}>Contoh patokan jujur: tambah 1 halaman baru sederhana mulai Rp250.000 (menyesuaikan isi). Tidak ada penambahan fitur yang dijalankan sebelum Anda menyetujui biaya dan jadwalnya secara tertulis.</p>
      </section>

      <KineticGallery />

      <section className={a.handover} aria-labelledby="handover-title">
        <div>
          <h2 id="handover-title">{fairExitRules.title}</h2>
          <p>Dikelola WUUS bukan berarti Anda terkunci. Seluruh hak merek, domain, dan aturan berhenti kami jelaskan terbuka sejak sebelum uang muka dibayar.</p>
          <div className={a.handoverSeal}><KeyRound size={26} aria-hidden="true" /><span>Domain milik usaha Anda.<br /><strong>Berhenti kapan saja, data bisa dibawa.</strong></span></div>
        </div>
        <dl>
          <div><dt><KeyRound size={20} aria-hidden="true" />{fairExitRules.items[0].label}</dt><dd>{fairExitRules.items[0].detail}</dd></div>
          <div><dt><ShieldCheck size={20} aria-hidden="true" />{fairExitRules.items[1].label}</dt><dd>{fairExitRules.items[1].detail}</dd></div>
          <div><dt><MonitorCheck size={20} aria-hidden="true" />{fairExitRules.items[2].label}</dt><dd>{fairExitRules.items[2].detail}</dd></div>
          <div><dt><FileCheck2 size={20} aria-hidden="true" />{fairExitRules.items[3].label}</dt><dd>{fairExitRules.items[3].detail}</dd></div>
        </dl>
      </section>

      <section id="process" className={a.process} aria-labelledby="process-title">
        <div className={a.processIntro}><h2 id="process-title">Dari kebutuhan usaha,<br />sampai dirawat berkala.</h2><p>Anda berhadapan langsung dengan tim yang mengerjakan desain, sistem, sekaligus yang merawat websitenya setelah tayang.</p>
          <div className={a.processBoard} role="img" aria-label="Diagram alur kerja WUUS: brief disepakati, pratinjau diperiksa, lalu tayang dan dirawat berkala">
            <div className={a.boardHeader}><LayoutTemplate size={20} /><strong>Alur Buat &amp; Kelola WUUS</strong><span>1 penanggung jawab</span></div>
            <div className={a.boardSteps}><span>Sepakati brief</span><ArrowRight size={18} /><span>Cek pratinjau</span><ArrowRight size={18} /><span>Dirawat rutin</span></div>
            <div className={a.projectSheet}><div><span>Status proyek</span><strong>Website hidup.<br />Anda fokus jualan.</strong><i /><i /></div><ul><li><Check size={16} />Server &amp; SSL terjaga</li><li><Check size={16} />Perbaikan bug cepat</li><li><Check size={16} />Update ringan terjadwal</li></ul></div>
            <div className={a.boardFooter}><FileCheck2 size={17} />Semua biaya &amp; kuota tertulis sejak awal, tanpa kejutan.</div>
          </div>
        </div>
        <ol className={a.steps}>{steps.map(([stepTitle, body], index) => <li key={stepTitle}><span>{index + 1}</span><div><h3>{stepTitle}</h3><p>{body}</p></div></li>)}</ol>
      </section>

      <section className={a.about} aria-labelledby="about-title"><div className={a.aboutInner}><StudioAvatar /><div><h2 id="about-title">Partner teknis UMKM,<br />bukan sekadar kirim file lalu selesai.</h2><p>WUUS beroperasi langsung dari Jakarta untuk membantu pemilik usaha di seluruh Indonesia memiliki website yang benar-benar terawat tanpa harus merekrut admin IT atau memahami urusan server.</p><p>Setiap bulan maupun tahun, Anda tahu apa yang kami jaga, berapa biayanya, berapa kali update ringan yang bisa dipakai, dan ke mana harus menghubungi saat ada kendala.</p></div></div></section>

      <section id="faq" className={a.faq} aria-labelledby="faq-title"><div><h2 id="faq-title">Pertanyaan yang paling sering<br />ditanyakan sebelum mulai.</h2><p>Semua aturan biaya, kuota update, kepemilikan domain, dan cara berhenti dijelaskan jujur di sini.</p><a href="#contact">Masih ada pertanyaan lain?<ArrowUpRight size={18} aria-hidden="true" /></a></div><div className={a.answers}>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
    </main>
  </MarketingShell>;
}
