"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, ChartNoAxesColumnIncreasing, LayoutPanelTop, PanelsTopLeft } from "lucide-react";
import { BrandArtwork } from "./brand-artwork";
import { StudioHeader } from "./studio-header";
import { UmkmInquiryForm } from "./umkm-inquiry-form";
import { umkmGeneralInquiry } from "@/lib/umkm-offers";
import base from "./marketing.module.css";
import s from "./studio-experience.module.css";
import h from "./studio-hero.module.css";

export function StudioExperience({ children, language = "id" }: { children: React.ReactNode; language?: "id" | "en" }) {
  const [night, setNight] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const visibility = () => { if (root.current) root.current.dataset.motion = document.hidden ? "paused" : "active"; };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);
  return <div ref={root} lang={language} className={[base.site, base.experience, s.experience].join(" ")} data-wuus-tone={night ? "night" : "day"}>
    <StudioHeader language={language} night={night} onToggleNight={() => setNight(value => !value)} />
    {children}
  </div>;
}

const greetings = [
  "Dibangunkan lalu dirawat setiap bulan.",
  "Server, SSL & perbaikan bug kami yang jaga.",
  "Mulai buat Rp750 ribu, sudah termasuk Kelola Bulan ke-1.",
];

export function StudioHero() {
  const section = useRef<HTMLElement>(null);
  const [greeting, setGreeting] = useState(0);
  useEffect(() => {
    const node = section.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => { node.dataset.visible = String(entry.isIntersecting); }, { threshold: .05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <section ref={section} className={h.hero} data-visible="true" aria-labelledby="studio-hero-title">
    <svg className={h.landscape} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="wuus-paper-back" x1="950" y1="280" x2="1430" y2="860" gradientUnits="userSpaceOnUse"><stop stopColor="var(--hero-fold-light)" /><stop offset="1" stopColor="var(--hero-fold-deep)" /></linearGradient>
        <linearGradient id="wuus-paper-front" x1="870" y1="520" x2="1150" y2="870" gradientUnits="userSpaceOnUse"><stop stopColor="var(--hero-fold-light)" /><stop offset=".58" stopColor="var(--hero-fold-mid)" /><stop offset="1" stopColor="var(--hero-fold-light)" /></linearGradient>
      </defs>
      <path d="M760 900C1090 720 994 253 1257 154C1346 121 1400 104 1500 28V900Z" fill="url(#wuus-paper-back)" />
      <path d="M760 900C1090 720 994 253 1257 154C1346 121 1400 104 1500 28" stroke="var(--hero-seam)" strokeWidth="2" />
      <path d="M445 925C794 804 982 750 1152 624C1292 521 1360 440 1500 455V925Z" fill="url(#wuus-paper-front)" />
      <path d="M445 925C794 804 982 750 1152 624C1292 521 1360 440 1500 455" stroke="var(--hero-seam)" strokeWidth="2" />
      <path d="M784 920C1120 861 1319 782 1500 668" stroke="var(--hero-seam)" strokeWidth="2" />
      <path d="M0 786C113 820 128 880 221 925H0Z" fill="var(--hero-fold-mid)" opacity=".45" />
    </svg>
    <div className={h.inner}>
      <div className={h.copy}>
        <h1 id="studio-hero-title">Website usaha dibuatkan<br /><span>dan dirawat.</span></h1>
        <p>Anda fokus jalankan usaha—kami yang membangun website, merawat server, menjaga SSL/backup, memperbaiki bug, dan memperbarui info ringan tiap bulan atau tahun.</p>
        <div className={h.actions}>
          <a href="#pricing" className={h.primary}>Lihat paket Buat &amp; Kelola <span><ArrowUpRight size={22} aria-hidden="true" /></span></a>
          <a href="#examples" className={h.price}><span><strong>Lihat contoh desain</strong></span><ArrowUpRight size={19} aria-hidden="true" /></a>
        </div>
        <p className={h.note}>Biaya buat mulai Rp750 ribu (termasuk Kelola Bulan ke-1). Pilih Kelola Bulanan Rp175rb atau Tahunan Rp1,75jt mulai bulan ke-2.</p>
      </div>
      <div className={h.world}>
        <div className={h.halo} aria-hidden="true" />
        <svg className={h.orbits} viewBox="0 0 720 720" fill="none" aria-hidden="true">
          <ellipse cx="360" cy="355" rx="335" ry="208" transform="rotate(-33 360 355)" stroke="var(--hero-orbit)" strokeWidth="1" />
          <ellipse cx="360" cy="355" rx="328" ry="225" transform="rotate(33 360 355)" stroke="var(--hero-orbit)" strokeWidth="1" strokeDasharray="2 7" />
          <ellipse cx="360" cy="359" rx="347" ry="192" transform="rotate(-12 360 359)" stroke="var(--hero-seam)" strokeWidth="1.5" />
        </svg>
        <div className={h.pedestal} aria-hidden="true"><i /><span /></div>
        <div className={h.planetFloat}>
          <button type="button" className={h.planet} data-wuus-sound="mascot" aria-label="Sapa teman studio WUUS" onClick={() => setGreeting(value => (value + 1) % greetings.length)}>
            <Image src="/images/studio/wuus-orbit-v2.webp" alt="Teman studio WUUS, globe keramik dengan orbit amber" width={960} height={960} priority sizes="(max-width:600px) 96vw, (max-width:999px) 560px, (max-width:1600px) 53vw, 780px" />
          </button>
        </div>
        <div className={h.browserTile} aria-hidden="true"><PanelsTopLeft size={36} strokeWidth={1.8} /></div>
        <div className={h.chartTile} aria-hidden="true"><ChartNoAxesColumnIncreasing size={36} strokeWidth={2.6} /></div>
        <div className={h.layoutTile} aria-hidden="true"><LayoutPanelTop size={37} strokeWidth={1.8} /></div>
        <i className={h.goldOne} aria-hidden="true" /><i className={h.goldTwo} aria-hidden="true" /><i className={h.pearlOne} aria-hidden="true" /><i className={h.pearlTwo} aria-hidden="true" />
        <p className={h.greeting} aria-live="polite"><svg className={h.spark} viewBox="0 0 32 36" fill="none" aria-hidden="true"><path d="M24 12L20 2M16 20L4 13M15 29L2 31" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>{greetings[greeting]}</p>
      </div>
    </div>
    <div className={h.bottom}>
      <span><i aria-hidden="true" />Server &amp; SSL terawat · Perbaikan bug ditanggung · Update ringan rutin</span>
      <a href="#examples">Jelajahi WUUS <ArrowDown size={17} aria-hidden="true" /></a>
      <span>Domain milik usaha Anda</span>
    </div>
  </section>;
}

export function StudioClosing() {
  return <footer id="contact" className={s.closing} aria-labelledby="studio-contact-title">
    <div className={s.horizon} aria-hidden="true" />
    <div className={s.closingIntake}>
      <div className={s.closingIntro}>
        <h2 id="studio-contact-title">Ceritakan usaha Anda.<br /><em>Kami bantu bangun dan merawatnya.</em></h2>
        <p>Kirim gambaran singkat usaha, pilih paket buat dan rencana kelola yang Anda inginkan. Anda mendapat penawaran tertulis dengan rincian cakupan, biaya, dan jadwal sebelum ada kewajiban bayar.</p>
        <div className={s.closingDirect}>
          <a href={umkmGeneralInquiry()} className={s.primary} target="_blank" rel="noreferrer">Konsultasi lewat WhatsApp <ArrowUpRight size={19} aria-hidden="true" /></a>
          <a href="mailto:hallo@webuntukusaha.com?subject=Konsultasi%20Buat%20dan%20Kelola%20Website">Atau email hallo@webuntukusaha.com <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
      </div>
      <div className={s.closingFormWrap}>
        <UmkmInquiryForm />
      </div>
    </div>
    <div className={s.footerDirectory}>
      <div><p>Jasa buat &amp; kelola website UMKM.<br />Studio independen di Jakarta,<br />melayani seluruh Indonesia.</p><a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a></div>
      <nav aria-label="Jelajahi WUUS"><a href="#services">Layanan</a><a href="#pricing">Paket Buat &amp; Kelola</a><a href="#scope">Kelola vs Tambah Fitur</a><a href="#examples">Contoh desain</a><a href="#faq">FAQ</a></nav>
      <nav aria-label="Informasi dan ketentuan"><Link href="/inquiries">Form konsultasi</Link><Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link><Link href="/kebijakan-privasi">Kebijakan privasi</Link><Link href="/blog">Catatan &amp; artikel</Link><a href="#main">Kembali ke atas <ArrowUpRight size={14} aria-hidden="true" /></a></nav>
    </div>
    <Link href="/" className={s.wordmark} aria-label="WUUS beranda"><BrandArtwork /></Link>
    <div className={s.closingMeta}><span>© {new Date().getFullYear()} WUUS · Web Untuk Usaha</span><span>Jakarta · Melayani seluruh Indonesia</span><div><Link href="/kebijakan-privasi">Privasi</Link><Link href="/syarat-ketentuan">Ketentuan proyek</Link></div></div>
  </footer>;
}
