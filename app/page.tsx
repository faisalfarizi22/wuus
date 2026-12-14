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
  ["Ngobrol & pilih paket", "Ceritakan usaha serta kota Anda, lalu pilih paket buat dan rencana perawatannya."],
  ["Setujui rincian & DP 50%", "Terima rincian tertulis berisi isi halaman, nama domain Anda, biaya, dan jadwal."],
  ["Uji coba & pelunasan", "Coba website di HP melalui link sementara; setelah revisi cocok, baru lunasi."],
  ["Tayang & kami rawat", "Website aktif dengan HTTPS dan gratis kelola bulan ke-1, lalu dirawat berkala."],
];

const questions = [
  ["Apa bedanya biaya buat di awal dengan biaya kelola?", "Biaya buat (Mulai Rp750rb, Tumbuh Rp1,75jt, Sistem Rp3,5jt) dibayar sekali di depan dan gratis kelola bulan ke-1. Mulai bulan ke-2 ada Kelola Web (Rp175rb/bln atau Rp1,75jt/thn) dan Kelola Sistem (Rp300rb/bln atau Rp3jt/thn) agar web terus terawat."],
  ["Lebih untung mana: bayar per bulan atau tahunan?", "Bulanan ringan di kas, boleh berhenti kapan saja (kabari H-7), dapat 1× update/bln dan bonus spanduk promo di bulan ke-6. Tahunan hemat 2 bulan, gratis perpanjang 1 domain (.com/.id maks. Rp250rb/thn) tahun ke-2, jatah update 2×/bln, dan harga terkunci 12 bulan."],
  ["Jatah 1× update ringan per bulan itu isinya apa saja?", "Dalam 1 pesan WhatsApp/Email (beres 1–3 hari kerja), Anda bisa mengubah maks. 3 bagian teks, 5 harga/info (atau +2 item sejenis), dan 3 foto siap pakai. Jatah berlaku per bulan berjalan, tidak diakumulasi."],
  ["Kalau ada error atau butuh tambah fitur bagaimana?", "Error pada website buatan WUUS, server, dan HTTPS dibereskan gratis selama langganan aktif (ditanggapi maks. 1 hari kerja). Tambah halaman (mulai Rp250rb) atau fitur baru dihitung tertulis dulu sebelum dikerjakan."],
  ["Apakah domain milik saya dan bagaimana cara berhentinya?", "Benar, domain (.com/.id) didaftarkan atas nama usaha Anda. Anda bebas berhenti setelah periode aktif selesai dengan membawa domain, salinan file, gambar, serta ekspor Excel/CSV."],
  ["Apa jadinya kalau telat bayar tagihan bulanan?", "Kami ingatkan H-7 sebelum jatuh tempo. Jika terlewat, web tetap hidup selama masa tenggang 14 hari sebelum nonaktif sementara, dan backup disimpan hingga hari ke-45."],
  ["Bagaimana kalau belum butuh sistem Rp3,5 juta atau soal SEO Google?", "Bila cukup dengan Website Mulai atau aplikasi gratis seperti SI APIK Bank Indonesia, kami arahkan ke sana. Setiap web dirapikan dasar SEO-nya, tapi kami tidak pernah menjanjikan peringkat 1 Google atau omzet pasti."],
];

const services = [
  {
    title: "Dibuatkan pas untuk kebutuhan usaha",
    text: "Pilih Website Mulai (1 halaman), Website Tumbuh (hingga 5 halaman), atau Sistem Satu Alur. Sudah gratis kelola bulan ke-1.",
    href: "#pricing",
    action: "Lihat paket pembuatan",
    Icon: LayoutTemplate,
  },
  {
    title: "Kami rawat terus agar aktif dan aman",
    text: "Hosting, gembok HTTPS, backup data, error teknis, hingga update ringan berkala tim kami yang jaga.",
    href: "#pricing",
    action: "Bandingkan Bulanan & Tahunan",
    Icon: ShieldCheck,
  },
  {
    title: "Mudah ditambah fitur saat berkembang",
    text: "Butuh halaman baru atau alur tambahan nanti? Tidak perlu buat ulang—tinggal tambah dengan biaya jelas di depan.",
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
          <div><h2 id="services-title">Tidak sekadar jadi,<br />lalu Anda dilepas sendirian.</h2><p>Anda fokus urus operasional harian. Biar tim WUUS yang membuatkan website sekaligus merawat sisi teknisnya agar selalu siap melayani pelanggan.</p></div>
          <div className={a.serviceDiagram} aria-hidden="true"><span>Buat di awal</span><div><i>Keamanan</i><i>Jaga Error</i><i>Update Rutin</i></div><span>Terus dirawat</span></div>
        </div>
        <div className={a.serviceRows}>{services.map(({ title: serviceTitle, text, href, action, Icon }) => <article key={serviceTitle}><Icon className={a.serviceIcon} aria-hidden="true" /><h3>{serviceTitle}</h3><p>{text}</p><a href={href}>{action}<ArrowUpRight size={17} aria-hidden="true" /></a></article>)}</div>
      </section>

      <UmkmPricing />

      <section id="scope" className={a.scopeSection} aria-labelledby="scope-title">
        <div className={a.scopeHead}>
          <h2 id="scope-title">Aturan yang jelas.<br />Mana perawatan, mana tambah fitur.</h2>
          <p>Supaya kerja sama jangka panjang nyaman, berikut beda cakupan paket Kelola dan pekerjaan tambah fitur.</p>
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
        <p className={a.scopeNote}>Patokan jujur: tambah 1 halaman baru mulai Rp250.000. Tambah fitur tidak dijalankan sebelum Anda menyetujui rincian biaya dan waktunya.</p>
      </section>

      <KineticGallery />

      <section className={a.handover} aria-labelledby="handover-title">
        <div>
          <h2 id="handover-title">{fairExitRules.title}</h2>
          <p>Website kami rawat harian, tapi Anda tetap memegang kendali atas domain, data, dan aturan berhenti yang jelas sejak awal.</p>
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
        <div className={a.processIntro}><h2 id="process-title">Dari ngobrol kebutuhan,<br />sampai terus dirawat tiap bulan.</h2><p>Anda berkomunikasi langsung dengan tim yang mendesain sekaligus merawat website setelah tayang.</p>
          <div className={a.processBoard} role="img" aria-label="Diagram alur kerja WUUS: sepakati kebutuhan, cek hasil uji coba, lalu tayang dan dirawat berkala">
            <div className={a.boardHeader}><LayoutTemplate size={20} /><strong>Alur Buat &amp; Kelola WUUS</strong><span>1 kontak langsung</span></div>
            <div className={a.boardSteps}><span>Sepakati brief</span><ArrowRight size={18} /><span>Cek hasil</span><ArrowRight size={18} /><span>Terus dirawat</span></div>
            <div className={a.projectSheet}><div><span>Status website</span><strong>Website aktif.<br />Anda fokus jualan.</strong><i /><i /></div><ul><li><Check size={16} />Keamanan &amp; cadangan aman</li><li><Check size={16} />Error cepat ditangani</li><li><Check size={16} />Update ringan terjadwal</li></ul></div>
            <div className={a.boardFooter}><FileCheck2 size={17} />Semua biaya dan jatah update ditulis jelas sejak awal.</div>
          </div>
        </div>
        <ol className={a.steps}>{steps.map(([stepTitle, body], index) => <li key={stepTitle}><span>{index + 1}</span><div><h3>{stepTitle}</h3><p>{body}</p></div></li>)}</ol>
      </section>

      <section className={a.about} aria-labelledby="about-title"><div className={a.aboutInner}><StudioAvatar /><div><h2 id="about-title">Partner teknis untuk UMKM,<br />bukan sekadar kirim file lalu selesai.</h2><p>WUUS beroperasi dari Jakarta melayani UMKM seluruh Indonesia—agar usaha punya website rapi dan terawat tanpa harus menggaji tim IT sendiri. Apa yang kami jaga, biayanya, jatah update, dan jalur bantuan semuanya jelas sejak awal.</p></div></div></section>

      <section id="faq" className={a.faq} aria-labelledby="faq-title"><div><h2 id="faq-title">Pertanyaan yang paling sering<br />ditanyakan sebelum mulai.</h2><p>Jawaban singkat soal biaya, jatah update, hak domain, dan cara berhenti.</p><a href="#contact">Masih ada pertanyaan lain?<ArrowUpRight size={18} aria-hidden="true" /></a></div><div className={a.answers}>{questions.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>
    </main>
  </MarketingShell>;
}
