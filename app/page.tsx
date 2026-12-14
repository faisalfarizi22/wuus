import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Globe, LayoutGrid, ListChecks, Plus } from "lucide-react";
import { MarketingShell } from "@/components/marketing/shell";
import { KineticGallery } from "@/components/marketing/kinetic-gallery";
import { SalesHero } from "@/components/marketing/sales-hero";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";
import panel from "@/components/marketing/studio-panels.module.css";
import a from "@/components/marketing/studio-audit.module.css";

const title = "Jasa Pembuatan Website dan Sistem Usaha | WUUS";
const description = "WUUS membuat website, katalog produk, dan sistem pencatatan pesanan. Lihat contoh desain, bandingkan paket, atau ceritakan kebutuhan usaha Anda.";
const socialImage = { url: "/opengraph-image", width: 1200, height: 630, alt: "WUUS · Web Untuk Usaha" };
export const metadata: Metadata = {
  title,
  description,
  openGraph: { title: "Website dan Sistem untuk Usaha Anda | WUUS", description, locale: "id_ID", images: [socialImage] },
  twitter: { card: "summary_large_image", title, description, images: [socialImage] },
};

const services = [
  { title: "Website", body: "Tampilkan profil, layanan, dan kontak di website usaha Anda.", Icon: Globe },
  { title: "Katalog", body: "Bantu pelanggan melihat produk, mengecek harga, dan bertanya lewat WhatsApp.", Icon: LayoutGrid },
  { title: "Sistem kerja", body: "Catat pesanan dan pantau statusnya dalam satu tempat.", Icon: ListChecks },
];

const steps = [
  ["Bahas kebutuhan", "Ceritakan cara kerja Anda sekarang dan apa yang ingin diperbaiki."],
  ["Bahas penawaran", "Kami jelaskan apa yang akan dibuat, berapa biayanya, dan kapan bisa selesai."],
  ["Coba hasilnya", "Lihat hasilnya dan sampaikan masukan sebelum website atau sistem mulai dipakai."],
];

const questions = [
  ["Apa yang perlu saya siapkan?", "Nama usaha, layanan atau produk, foto, dan nomor kontak. Jika belum lengkap, kirim yang sudah ada untuk dibahas."],
  ["Bisa pakai domain sendiri?", "Bisa. Kalau belum punya, kami bantu mendaftarkan domain .com atau .id atas nama usaha Anda. Biayanya kami cantumkan dalam penawaran."],
  ["Apa saja yang bisa saya minta untuk diperbarui?", "Anda bisa meminta perubahan teks, foto, atau harga. Jatah pembaruan setiap bulan adalah satu kali untuk paket bulanan dan dua kali untuk paket tahunan. Halaman dan fitur baru perlu penawaran terpisah."],
  ["Bagaimana jika desainnya belum cocok?", "Anda bisa meminta revisi saat melihat pratinjau. Website Mulai mencakup satu putaran revisi, dua paket lain masing-masing dua putaran."],
  ["Kalau berhenti, apakah website bisa dipindahkan?", "Ya. Setelah masa layanan selesai, Anda bisa membawa domain, file, gambar dan data pesanan jika ada. Untuk paket bulanan, beri tahu kami minimal tujuh hari sebelum jatuh tempo."],
];

export default function Home() {
  return <MarketingShell language="id" experience>
    <main id="main" className={a.page}>
      <SalesHero language="id" />
      <section id="services" className={`${panel.panel} ${a.services}`} aria-labelledby="services-title">
        <div className={a.serviceCopy}>
          <h2 id="services-title">Yang bisa kami bantu</h2>
          <div className={a.serviceList}>{services.map(({ title, body, Icon }) => <article key={title}>
            <span className={a.serviceIcon}><Icon size={23} aria-hidden="true" /></span>
            <div><h3>{title}</h3><p>{body}</p></div>
          </article>)}</div>
          <a className={a.serviceLink} href="#examples">Lihat contoh desain <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
        <div className={a.serviceArt} aria-hidden="true">
          <div className={a.previewBack}><Image src="/images/concepts/ruang-kayu/preview-v2.webp" alt="" fill sizes="(max-width: 760px) 68vw, (max-width: 1600px) 34vw, 560px" /></div>
          <div className={a.previewFront}><Image src="/images/concepts/bersih-laundry/preview-v2.webp" alt="" fill sizes="(max-width: 760px) 64vw, (max-width: 1600px) 30vw, 510px" /></div>
        </div>
      </section>
      <KineticGallery />
      <section className={`${panel.panel} ${a.process}`} id="process" aria-labelledby="process-title">
        <div className={a.processIntro}>
          <h2 id="process-title">Dari kebutuhan ke solusi</h2>
          <a href="#contact">Bicarakan proyek Anda <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
        <ol className={a.steps}>{steps.map(([title, body], index) => (
          <li key={title}>
            <span aria-hidden="true">{index + 1}</span>
            <div><h3>{title}</h3><p>{body}</p></div>
          </li>
        ))}</ol>
      </section>
      <UmkmPricing />
      <section id="faq" className={a.faq} aria-labelledby="faq-title">
        <div><h2 id="faq-title">Sebelum mulai</h2><Link href="/paket">Lihat rincian paket <ArrowUpRight size={17} aria-hidden="true" /></Link></div>
        <div>{questions.map(([question, answer]) => (
          <details key={question}><summary>{question}<Plus aria-hidden="true" size={20}/></summary><p>{answer}</p></details>
        ))}</div>
      </section>
    </main>
  </MarketingShell>;
}
