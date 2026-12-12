import type { Metadata } from "next";
import { ArrowRight, ArrowUpRight, Check, FileCheck2, KeyRound, LayoutTemplate, MonitorCheck, ShieldCheck, Wrench } from "lucide-react";
import { MarketingShell, StudioAvatar } from "@/components/marketing/shell";
import { KineticGallery } from "@/components/marketing/kinetic-gallery";
import { SalesHero } from "@/components/marketing/sales-hero";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";
import { fairExitRules, scopeComparisonRows } from "@/lib/umkm-offers";
import a from "@/components/marketing/studio-audit.module.css";

const title = "Jasa Buat & Kelola Website Usaha UMKM Mulai Rp750 Ribu | WUUS";
const description = "Website usaha dibuatkan mulai Rp750 ribu lalu dirawat bulanan atau tahunan: keamanan website, cadangan data, perbaikan error teknis, dan bantuan update ringan berkala untuk UMKM Indonesia.";
const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "WUUS — Jasa Buat & Kelola Website Usaha untuk UMKM Indonesia" };
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title: "Buat & Kelola Website UMKM | WUUS", description, locale: "id_ID", images: [socialImage] },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

const steps = [
  ["Ngobrol & pilih paket", "Ceritakan usaha Anda, kota lokasi, dan tujuannya. Pilih paket pembuatan yang pas serta rencana perawatan Bulanan atau Tahunan."],
  ["Setujui rincian & uang muka 50%", "Kami kirimkan rincian tertulis berisi daftar halaman, fitur, nama domain atas nama usaha Anda, biaya, serta jadwalnya sebelum uang muka (DP) dibayar."],
  ["Cek hasil uji coba & pelunasan", "Anda coba dulu tampilan website di HP dan laptop lewat link sementara. Setelah revisi beres dan sesuai, baru lakukan pelunasan."],
  ["Resmi tayang & langsung kami rawat", "Website mengudara dengan gembok aman (HTTPS) serta gratis perawatan bulan ke-1. Selanjutnya keamanan, cadangan data, error, dan update ringan tetap kami jaga."],
];

const questions = [
  ["Apa bedanya biaya pembuatan di awal dengan biaya kelola tiap bulan atau tahun?", "Biaya pembuatan awal (Website Mulai Rp750.000, Website Tumbuh Rp1.750.000, atau Sistem Satu Alur Rp3.500.000) cukup dibayar sekali di depan, dan sudah termasuk gratis layanan kelola bulan pertama. Mulai bulan ke-2 (atau langsung bayar tahunan di muka), Anda tinggal pilih Kelola Web (Rp175.000/bln atau Rp1.750.000/thn) atau Kelola Sistem (Rp300.000/bln atau Rp3.000.000/thn) supaya server, keamanan HTTPS, cadangan data, perbaikan error, dan update isi rutin tetap kami tangani."],
  ["Lebih untung mana: bayar per bulan atau langsung per tahun?", "Dua-duanya dirancang menguntungkan sesuai kondisi keuangan usaha Anda. Bayar Bulanan lebih ringan di kas dan tidak mengikat lama (boleh berhenti asal kabari minimal 7 hari sebelum tagihan bulan depan), tetap dapat perbaikan error, jatah 1× update ringan/bulan, serta hadiah pembaruan spanduk promo di bulan ke-6. Sementara Bayar Tahunan langsung gratis 2 bulan penuh, dapat perpanjangan nama domain (.com/.id maks. Rp250rb/thn) di tahun berikutnya, jatah update 2×/bulan, cek kerapian tahunan, plus harga terkunci selama 12 bulan."],
  ["Memangnya 1× update ringan per bulan itu boleh minta apa saja?", "Dalam 1 kali permintaan (dikumpulkan dalam 1 pesan WhatsApp atau Email, beres 1–3 hari kerja), Anda bisa menggabungkan: ubah hingga 3 bagian tulisan yang ada (info promo, jam buka, pengumuman), perbarui hingga 5 harga atau keterangan produk yang sudah tampil (atau tukar/tambah maksimal 2 produk baru di susunan yang sama), serta ganti maksimal 3 foto siap pakai. Jatah ini berlaku per bulan berjalan dan tidak ditabung ke bulan berikutnya."],
  ["Kalau ada kendala error, apakah gratis atau kena biaya lagi?", "Selama paket kelola aktif, perbaikan error teknis atau kendala fungsi pada website buatan WUUS, urusan hosting, dan keamanan HTTPS semuanya kami tangani gratis tanpa biaya tambahan (dibalas maksimal 1 hari kerja). Biaya tambahan hanya muncul bila Anda ingin menambah halaman baru (mulai Rp250.000/halaman), merombak total desain, atau menambah fitur sistem baru—dan itu pun selalu kami hitung tertulis dulu untuk disetujui sebelum dikerjakan."],
  ["Apakah nama domain (.com / .id) benar-benar atas nama usaha saya?", "Benar. Alamat domain didaftarkan menggunakan identitas usaha Anda sendiri. WUUS hanya membantu merawat sisi teknisnya supaya Anda terima beres tanpa perlu takut nama domainnya ditahan."],
  ["Bagaimana kalau suatu saat saya ingin berhenti memakai jasa kelola WUUS?", "Boleh sekali. Anda bebas berhenti kapan pun setelah periode yang sudah dibayar selesai (kabari 7 hari sebelum jatuh tempo untuk bulanan, atau di akhir masa 12 bulan untuk tahunan). Anda tetap membawa pulang hak atas nama domain plus salinan file dan gambar website (termasuk file Excel/CSV data bila memakai Sistem Satu Alur)."],
  ["Apa yang terjadi seandainya saya telat membayar tagihan bulanan?", "Kami akan mengingatkan dengan sopan 7 hari sebelum tanggal jatuh tempo. Kalau terlewat, website tidak langsung mati—ada masa tenggang 14 hari kalender dengan tampilan tetap menyala. Lewat 14 hari tanpa kabar, website kami nonaktifkan sementara tanpa menghapus data usaha Anda, dan salinan cadangannya kami simpan hingga hari ke-45."],
  ["Lokasi saya di luar Pulau Jawa, apakah tetap bisa dibantu?", "Bisa sekali. WUUS melayani UMKM dari seluruh Indonesia secara online dari Jakarta—mulai dari diskusi kebutuhan, pengecekan hasil website, revisi, hingga perawatan bulanannya."],
  ["Kalau usaha saya ternyata belum butuh sistem khusus Rp3,5 juta bagaimana?", "Kami akan bilang apa adanya. Bila kebutuhan usaha Anda ternyata cukup diselesaikan lewat Website Mulai/Tumbuh atau aplikasi gratis siap pakai seperti SI APIK dari Bank Indonesia, kami akan menyarankan opsi yang paling hemat tersebut."],
  ["Apakah website ini dijamin langsung muncul di halaman 1 Google?", "Setiap website sudah kami rapikan pengaturan dasarnya supaya mudah dibaca dan diindeks Google. Namun posisi hasil pencarian serta jumlah omzet dipengaruhi persaingan pasar dan isi usaha masing-masing, sehingga WUUS tidak pernah menjanjikan peringkat 1 secara pasti atau jaminan omzet."],
];

const services = [
  {
    title: "Dibuatkan pas untuk kebutuhan usaha Anda",
    text: "Pilih Website Mulai (1 halaman rapi), Website Tumbuh (katalog hingga 5 halaman), atau Sistem Satu Alur untuk merapikan pesanan. Sudah langsung gratis perawatan bulan ke-1.",
    href: "#pricing",
    action: "Lihat paket pembuatan",
    Icon: LayoutTemplate,
  },
  {
    title: "Kami rawat terus agar tetap aktif dan aman",
    text: "Anda tidak perlu pusing soal hosting, gembok aman (HTTPS), cadangan data, atau website mendadak error. Semuanya kami jaga, lengkap dengan bantu update ringan berkala.",
    href: "#pricing",
    action: "Bandingkan Bulanan & Tahunan",
    Icon: ShieldCheck,
  },
  {
    title: "Mudah ditambah fitur saat usaha berkembang",
    text: "Jika nanti butuh halaman baru atau alur catatan tambahan, Anda tidak perlu buat ulang dari nol. Tinggal ajukan penambahan fitur dengan biaya jelas sejak awal.",
    href: "#scope",
    action: "Lihat batas Kelola & Tambah Fitur",
    Icon: Wrench,
  },
];

export default function Home() {
  return <MarketingShell language="id" experience>
    <main id="main" className={a.page}>
      <SalesHero language="id" />

      <section id="services" className={a.services} aria-labelledby="services-title">
        <div className={a.serviceHead}>
          <div><h2 id="services-title">Tidak sekadar jadi,<br />lalu Anda dilepas sendirian.</h2><p>Anda punya banyak urusan usaha setiap hari. Biar tim WUUS yang membuatkan website sekaligus merawat operasional teknisnya agar selalu siap dikunjungi pelanggan.</p></div>
          <div className={a.serviceDiagram} aria-hidden="true"><span>Buat di awal</span><div><i>Keamanan</i><i>Jaga Error</i><i>Update Rutin</i></div><span>Terus dirawat</span></div>
        </div>
        <div className={a.serviceRows}>{services.map(({ title: serviceTitle, text, href, action, Icon }) => <article key={serviceTitle}><Icon className={a.serviceIcon} aria-hidden="true" /><h3>{serviceTitle}</h3><p>{text}</p><a href={href}>{action}<ArrowUpRight size={17} aria-hidden="true" /></a></article>)}</div>
      </section>

      <UmkmPricing />

      <section id="scope" className={a.scopeSection} aria-labelledby="scope-title">
        <div className={a.scopeHead}>
          <h2 id="scope-title">Aturan yang jelas.<br />Mana perawatan, mana tambah fitur.</h2>
          <p>Supaya kerja sama jangka panjang nyaman dan tidak ada salah paham soal biaya, berikut perbedaan pekerjaan yang sudah termasuk paket Kelola dan pekerjaan tambah fitur.</p>
        </div>
        <div className={a.scopeTableWrap}>
          <table className={a.scopeTable}>
            <caption className="sr-only">Perbandingan cakupan paket Kelola WUUS dengan pekerjaan tambah fitur terpisah</caption>
            <thead>
              <tr>
                <th scope="col">Bagian Layanan</th>
                <th scope="col">Sudah Termasuk Paket Kelola (Rp0 Tambahan)</th>
                <th scope="col">Biaya Terpisah (Disepakati Dulu Sebelum Dikerjakan)</th>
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
        <p className={a.scopeNote}>Contoh patokan jujur: menambah 1 halaman baru sederhana biayanya mulai Rp250.000 (menyesuaikan isi). Tidak ada penambahan fitur apa pun yang dijalankan sebelum Anda menyetujui rincian biaya dan waktunya.</p>
      </section>

      <KineticGallery />

      <section className={a.handover} aria-labelledby="handover-title">
        <div>
          <h2 id="handover-title">{fairExitRules.title}</h2>
          <p>Website memang kami yang kelola sehari-hari, tapi Anda tidak pernah terkunci. Aturan nama domain, telat bayar, dan cara berhenti semuanya dijelaskan di awal.</p>
          <div className={a.handoverSeal}><KeyRound size={26} aria-hidden="true" /><span>Nama domain milik usaha Anda.<br /><strong>Berhenti kapan saja, file &amp; data bisa dibawa.</strong></span></div>
        </div>
        <dl>
          <div><dt><KeyRound size={20} aria-hidden="true" />{fairExitRules.items[0].label}</dt><dd>{fairExitRules.items[0].detail}</dd></div>
          <div><dt><ShieldCheck size={20} aria-hidden="true" />{fairExitRules.items[1].label}</dt><dd>{fairExitRules.items[1].detail}</dd></div>
          <div><dt><MonitorCheck size={20} aria-hidden="true" />{fairExitRules.items[2].label}</dt><dd>{fairExitRules.items[2].detail}</dd></div>
          <div><dt><FileCheck2 size={20} aria-hidden="true" />{fairExitRules.items[3].label}</dt><dd>{fairExitRules.items[3].detail}</dd></div>
        </dl>
      </section>

      <section id="process" className={a.process} aria-labelledby="process-title">
        <div className={a.processIntro}><h2 id="process-title">Dari ngobrol kebutuhan,<br />sampai terus dirawat tiap bulan.</h2><p>Anda berkomunikasi langsung dengan tim yang membuat desainnya sekaligus tim yang nanti merawat website Anda setelah tayang.</p>
          <div className={a.processBoard} role="img" aria-label="Diagram alur kerja WUUS: sepakati kebutuhan, cek hasil uji coba, lalu tayang dan dirawat berkala">
            <div className={a.boardHeader}><LayoutTemplate size={20} /><strong>Alur Buat &amp; Kelola WUUS</strong><span>1 kontak langsung</span></div>
            <div className={a.boardSteps}><span>Sepakati brief</span><ArrowRight size={18} /><span>Cek hasil</span><ArrowRight size={18} /><span>Terus dirawat</span></div>
            <div className={a.projectSheet}><div><span>Status website</span><strong>Website aktif.<br />Anda fokus jualan.</strong><i /><i /></div><ul><li><Check size={16} />Keamanan &amp; cadangan aman</li><li><Check size={16} />Error cepat ditangani</li><li><Check size={16} />Update ringan terjadwal</li></ul></div>
            <div className={a.boardFooter}><FileCheck2 size={17} />Semua biaya dan jatah update ditulis jelas sejak awal.</div>
          </div>
        </div>
        <ol className={a.steps}>{steps.map(([stepTitle, body], index) => <li key={stepTitle}><span>{index + 1}</span><div><h3>{stepTitle}</h3><p>{body}</p></div></li>)}</ol>
      </section>

      <section className={a.about} aria-labelledby="about-title"><div className={a.aboutInner}><StudioAvatar /><div><h2 id="about-title">Partner teknis untuk UMKM,<br />bukan sekadar kirim file lalu selesai.</h2><p>WUUS beroperasi langsung dari Jakarta untuk membantu pemilik usaha di seluruh Indonesia punya website yang rapi dan terawat—tanpa harus menggaji tim IT sendiri atau menghafal istilah teknis server.</p><p>Baik Anda memilih bayar bulanan maupun tahunan, semuanya dibuat jelas sejak awal: apa yang kami jaga, berapa biayanya, seberapa banyak update ringan yang bisa diminta, dan ke mana menghubungi saat perlu bantuan.</p></div></div></section>

      <section id="faq" className={a.faq} aria-labelledby="faq-title"><div><h2 id="faq-title">Pertanyaan yang paling sering<br />ditanyakan sebelum mulai.</h2><p>Semua hal penting seputar biaya, jatah update, nama domain, dan cara berhenti kami jawab terbuka di sini.</p><a href="#contact">Masih ada pertanyaan lain?<ArrowUpRight size={18} aria-hidden="true" /></a></div><div className={a.answers}>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
    </main>
  </MarketingShell>;
}
