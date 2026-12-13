import type { Metadata } from "next";
import { ArrowUpRight, Check, KeyRound, LayoutTemplate, ShieldCheck } from "lucide-react";
import { MarketingShell } from "@/components/marketing/shell";
import { ConceptShowcase } from "@/components/marketing/concept-showcase";
import { RulesTabs } from "@/components/marketing/rules-tabs";
import { SalesHero } from "@/components/marketing/sales-hero";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";
import a from "@/components/marketing/studio-audit.module.css";

const title = "Jasa Buat & Kelola Website Usaha UMKM Mulai Rp750 Ribu | WUUS";
const description = "Website usaha dibuatkan mulai Rp750 ribu lalu dirawat bulanan atau tahunan: keamanan HTTPS, backup data, perbaikan error, dan update ringan rutin untuk UMKM Indonesia.";
const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "WUUS — Jasa Buat & Kelola Website Usaha untuk UMKM Indonesia" };
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title: "Buat & Kelola Website UMKM | WUUS", description, locale: "id_ID", images: [socialImage] },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

const steps = [
  ["01", "Paket & Kebutuhan", "Diskusi singkat", "Pilih paket sesuai ukuran usaha dan rencana kelolanya."],
  ["02", "Rincian & DP 50%", "Setujui biaya", "Terima rincian tertulis berisi isi halaman, domain & jadwal."],
  ["03", "Link Uji Coba", "Cek di HP dulu", "Coba tampilan langsung dan ajukan revisi sebelum pelunasan."],
  ["04", "Tayang & Dirawat", "Gratis bln ke-1", "Website aktif dengan HTTPS, lalu kami rawat setiap bulan."],
] as const;

const questions = [
  [
    "Apa bedanya biaya buat awal dengan biaya kelola?",
    "Biaya buat (Mulai Rp750rb, Tumbuh Rp1,75jt, Sistem Rp3,5jt) dibayar sekali di depan dan sudah gratis kelola bulan ke-1. Mulai bulan ke-2 tersedia paket Kelola Web (Rp175rb/bln) atau Kelola Sistem (Rp300rb/bln) agar website terus aman dan terawat.",
  ],
  [
    "Lebih untung bayar bulanan atau langsung tahunan?",
    "Bulanan lebih ringan di kas dan boleh berhenti kapan saja (kabari H-7), tetap dapat jatah 1× update/bln dan bonus spanduk promo di bulan ke-6. Tahunan langsung hemat 2 bulan, dapat perpanjangan 1 domain di tahun ke-2 (maks. Rp250rb/thn), jatah 2× update/bln, dan tarif terkunci 12 bulan.",
  ],
  [
    "Apa saja yang masuk jatah 1× update ringan per bulan?",
    "Dalam 1 pesan WhatsApp atau Email (beres 1–3 hari kerja), Anda bisa menggabungkan ubah maks. 3 bagian teks, perbarui 5 harga/info (atau +2 item sejenis), serta tukar 3 foto siap pakai. Jatah tidak ditabung ke bulan depan.",
  ],
  [
    "Kalau ada error atau butuh tambah fitur bagaimana?",
    "Error teknis pada website buatan WUUS, server, dan HTTPS dibereskan gratis selama langganan aktif (respon maks. 1 hari kerja). Penambahan halaman baru (mulai Rp250rb) atau fitur baru dihitung tertulis terlebih dulu.",
  ],
  [
    "Bagaimana hak domain, telat bayar, dan cara berhentinya?",
    "Domain .com/.id didaftarkan atas nama usaha Anda. Jika telat bayar ada masa tenggang 14 hari (backup disimpan s.d. hari ke-45); jika berhenti setelah periode aktif, domain beserta file & CSV data tetap Anda bawa.",
  ],
  [
    "Bagaimana kalau usaha saya ternyata belum butuh sistem Rp3,5 juta?",
    "Kami beri tahu apa adanya. Jika cukup memakai Website Mulai/Tumbuh atau aplikasi gratis seperti SI APIK Bank Indonesia, kami arahkan ke opsi paling hemat tersebut dulu.",
  ],
] as const;

export default function Home() {
  return (
    <MarketingShell language="id" experience>
      <main id="main" className={a.page}>
        <SalesHero language="id" />

        <section id="services" className={a.storiesSection} aria-labelledby="services-title">
          <div className={a.storiesHead}>
            <p className={a.eyebrow}>Kenapa Buat &amp; Kelola</p>
            <h2 id="services-title">Tidak sekadar jadi,<br />lalu Anda dilepas sendirian.</h2>
          </div>

          <div className={a.storiesStack}>
            <article className={`${a.storyCard} ${a.storyLight}`}>
              <div className={a.storyCopy}>
                <span className={a.storyNumber}>01 · Pembuatan Awal</span>
                <h3>Website rapi sesuai ukuran usaha.</h3>
                <p>Pilih landing page ringkas, katalog 5 halaman, atau sistem pencatatan pesanan. Cukup DP 50% di awal, pelunasan setelah hasil uji coba cocok.</p>
                <a href="#pricing">Lihat 3 paket pembuatan<ArrowUpRight size={17} aria-hidden="true" /></a>
              </div>
              <div className={a.storyMockup} aria-hidden="true">
                <div className={a.mockupHeader}><LayoutTemplate size={16} /><span>Pilihan Buat Sekali</span></div>
                <div className={a.mockupRows}>
                  <div className={a.mockupRow}><strong>Website Mulai</strong><span>Rp750rb</span></div>
                  <div className={a.mockupRow}><strong>Website Tumbuh</strong><span>Rp1,75jt</span></div>
                  <div className={a.mockupRow}><strong>Sistem Satu Alur</strong><span>Rp3,5jt</span></div>
                </div>
                <p className={a.mockupFoot}>Sudah termasuk gratis kelola bulan ke-1</p>
              </div>
            </article>

            <article className={`${a.storyCard} ${a.storyNavy}`}>
              <div className={a.storyMockup} aria-hidden="true">
                <div className={a.mockupHeader}><ShieldCheck size={16} /><span>Panel Kelola WUUS</span></div>
                <div className={a.mockupRows}>
                  <div className={a.mockupRow}><strong>Hosting &amp; HTTPS</strong><span className={a.statusOk}><Check size={13} />Aktif</span></div>
                  <div className={a.mockupRow}><strong>Backup Data</strong><span className={a.statusOk}><Check size={13} />Terjadwal</span></div>
                  <div className={a.mockupRow}><strong>Perbaikan Error</strong><span>Rp0 tambahan</span></div>
                  <div className={a.mockupRow}><strong>Update Ringan</strong><span>1× / 2× sebulan</span></div>
                </div>
              </div>
              <div className={a.storyCopy}>
                <span className={a.storyNumber}>02 · Perawatan Berkala</span>
                <h3>Server, keamanan &amp; update kami jaga.</h3>
                <p>Anda tidak perlu repot memantau hosting atau bingung mencari developer saat promo berganti. Kendala teknis ditanggapi maks. 1 hari kerja.</p>
                <a href="#pricing">Bandingkan Bulanan &amp; Tahunan<ArrowUpRight size={17} aria-hidden="true" /></a>
              </div>
            </article>

            <article className={`${a.storyCard} ${a.storySand}`}>
              <div className={a.storyCopy}>
                <span className={a.storyNumber}>03 · Aturan &amp; Hak Milik</span>
                <h3>Semua jelas di depan, tanpa jebakan.</h3>
                <p>Domain resmi didaftarkan atas nama usaha Anda sendiri. Tidak ada kontrak memaksa, dan Anda bebas membawa file serta data saat berhenti.</p>
                <a href="#scope">Cek batas Kelola &amp; hak domain<ArrowUpRight size={17} aria-hidden="true" /></a>
              </div>
              <div className={a.storyMockup} aria-hidden="true">
                <div className={a.mockupHeader}><KeyRound size={16} /><span>Kepemilikan Klien</span></div>
                <div className={a.mockupRows}>
                  <div className={a.mockupRow}><strong>Domain .com / .id</strong><span>Atas nama usaha</span></div>
                  <div className={a.mockupRow}><strong>Masa Tenggang</strong><span>14 hari + backup 45 hari</span></div>
                  <div className={a.mockupRow}><strong>Tambah Fitur</strong><span>Disepakati tertulis dulu</span></div>
                </div>
              </div>
            </article>
          </div>
        </section>

        <UmkmPricing />
        <ConceptShowcase />

        <section id="process" className={a.processSection} aria-labelledby="process-title">
          <div className={a.processHead}>
            <div>
              <p className={a.eyebrow}>Alur Kerja</p>
              <h2 id="process-title">Dari ngobrol sampai terus dirawat.</h2>
            </div>
            <p>Dikerjakan langsung oleh tim WUUS di Jakarta untuk UMKM di seluruh Indonesia.</p>
          </div>
          <ol className={a.processGrid}>
            {steps.map(([num, tag, stepTitle, body]) => (
              <li key={num} className={a.processCard}>
                <div className={a.processTop}>
                  <span className={a.processNum}>{num}</span>
                  <span className={a.processTag}>{tag}</span>
                </div>
                <h3>{stepTitle}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ol>
        </section>

        <RulesTabs />

        <section id="faq" className={a.faqSection} aria-labelledby="faq-title">
          <div className={a.faqIntro}>
            <p className={a.eyebrow}>Tanya Jawab</p>
            <h2 id="faq-title">Pertanyaan yang paling sering ditanyakan.</h2>
            <p>Ringkasan jujur soal biaya, jatah update, hak domain, dan cara berhenti.</p>
            <a href="#contact">Masih ada pertanyaan lain?<ArrowUpRight size={17} aria-hidden="true" /></a>
          </div>
          <div className={a.answers}>
            {questions.map(([question, answer], idx) => (
              <details key={question} open={idx === 0}>
                <summary>{question}</summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
