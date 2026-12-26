import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { umkmConsultationPath } from "@/lib/umkm-offers";
import { ArrowUpRight, Globe, LayoutGrid, ListChecks, Plus } from "lucide-react";
import { MarketingShell } from "@/components/marketing/shell";
import { KineticGallery } from "@/components/marketing/kinetic-gallery";
import { SalesHero } from "@/components/marketing/sales-hero";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";
import panel from "@/components/marketing/studio-panels.module.css";
import { propertyBridge, featuredHome, tourUrl } from "@/components/property/collection";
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
  { title: "Website", body: "Profil usaha, layanan, dan kontak.", Icon: Globe },
  { title: "Katalog", body: "Daftar produk, harga, dan pemesanan melalui WhatsApp.", Icon: LayoutGrid },
  { title: "Sistem", body: "Pengelolaan pesanan dan operasional usaha.", Icon: ListChecks },
];

const steps = [
  ["Konsultasi", "Diskusikan kebutuhan usaha Anda."],
  ["Penawaran", "Dapatkan penawaran biaya dan perkiraan waktu pengerjaan."],
  ["Pengerjaan dan revisi", "Tinjau hasil dan ajukan revisi sebelum digunakan."],
];

const questions = [
  ["Apa yang perlu saya siapkan?", "Nama usaha, layanan atau produk, foto, dan nomor kontak. Jika belum lengkap, kirim yang sudah ada untuk dibahas."],
  ["Apakah saya bisa menggunakan domain sendiri?", "Bisa. Kalau belum punya, kami bantu mendaftarkan domain .com atau .id atas nama usaha Anda. Biayanya kami cantumkan dalam penawaran."],
  ["Apa saja yang bisa saya minta untuk diperbarui?", "Anda bisa meminta perubahan teks, foto, atau harga. Cakupan pembaruan konten dituliskan dalam penawaran. Penambahan halaman atau fitur baru akan dikenakan biaya terpisah."],
  ["Bagaimana jika desainnya belum cocok?", "Anda dapat mengajukan revisi setelah melihat hasil awal website. Plus mencakup maksimal dua putaran. Pro dan Ultra mencakup maksimal tiga putaran dalam cakupan yang disepakati."],
  ["Apakah website bisa dipindahkan jika saya berhenti berlangganan?", "Ya. Setelah masa layanan selesai, Anda bisa membawa domain, file, gambar dan data pesanan jika ada. Untuk paket bulanan, beri tahu kami minimal tujuh hari sebelum jatuh tempo."],
];

export default function Home() {
  return <MarketingShell language="id" experience>
    <main id="main" className={a.page}>
      <SalesHero language="id" />
      <section id="services" className={`${panel.panel} ${a.services}`} aria-labelledby="services-title">
        <div className={a.serviceCopy}>
          <h2 id="services-title">Layanan untuk usaha Anda</h2>
          <div className={a.serviceList}>{services.map(({ title, body, Icon }) => <article key={title}>
            <span className={a.serviceIcon}><Icon size={23} aria-hidden="true" /></span>
            <div><h3>{title}</h3><p>{body}</p></div>
          </article>)}</div>
          <div className="flex flex-wrap gap-x-6">
            <a className={a.serviceLink} href="#examples">Lihat contoh desain <ArrowUpRight size={17} aria-hidden="true" /></a>
          </div>
        </div>
        <div className={a.serviceArt} aria-hidden="true">
          <div className={a.previewBack}><Image src="/images/concepts/ruang-kayu/preview-v2.webp" alt="" fill sizes="(max-width: 760px) 68vw, (max-width: 1600px) 34vw, 560px" /></div>
          <div className={a.previewFront}><Image src="/images/concepts/bersih-laundry/preview-v2.webp" alt="" fill sizes="(max-width: 760px) 64vw, (max-width: 1600px) 30vw, 510px" /></div>
        </div>
      </section>
      <section id="properti" className={`${panel.panel} ${a.estate}`} aria-labelledby="estate-title">
        <figure className={a.estateView}>
          <picture>
            <source media="(max-width: 760px)" srcSet="/images/studio/aksara-narrow-sore.webp" />
            <Image src="/images/studio/aksara-wide-sore.webp" alt="Fasad rumah dua lantai tipe 72/120 dengan kisi kayu dan taman depan" width={2000} height={960} unoptimized loading="eager" fetchPriority="low" />
          </picture>
          <figcaption>{featuredHome.name} <span>Contoh desain</span></figcaption>
        </figure>
        <div className={a.estateCopy}>
          <span className={a.estateLabel}>WUUS Properti 3D</span>
          <h2 id="estate-title">Dari denah ke <em>tur virtual.</em></h2>
          <p>{propertyBridge}</p>
          <div className={a.estateLinks}>
            <Link prefetch={false} href={tourUrl(featuredHome)}>Jelajahi rumah dalam 3D <ArrowUpRight size={18} aria-hidden /></Link>
            <Link prefetch={false} href="/properti-3d">Lihat halaman Properti</Link>
          </div>
        </div>
      </section>
      <KineticGallery />
      <section className={`${panel.panel} ${a.process}`} id="process" aria-labelledby="process-title">
        <div className={a.processIntro}>
          <h2 id="process-title">Dari konsultasi hingga website siap digunakan</h2>
          <Link href={umkmConsultationPath}>Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" /></Link>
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
        <h2 id="faq-title">Pertanyaan yang sering diajukan</h2>
        <div>{questions.map(([question, answer]) => (
          <details key={question}><summary>{question}<Plus aria-hidden="true" size={20}/></summary><p>{answer}</p></details>
        ))}</div>
      </section>
    </main>
  </MarketingShell>;
}
