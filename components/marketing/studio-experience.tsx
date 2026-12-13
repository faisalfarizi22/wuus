"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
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
  "Website dibuatkan, lalu kami rawat setiap bulan.",
  "Server, gembok HTTPS & error teknis kami yang jaga.",
  "Mulai Rp750rb, sudah gratis kelola bulan ke-1.",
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
    <div className={h.inner}>
      <div className={h.copyCard}>
        <span className={h.eyebrow}>Buat &amp; Kelola Website UMKM</span>
        <h1 id="studio-hero-title">Website usaha dibuatkan,<br /><span>lalu kami rawat.</span></h1>
        <p className={h.lead}>Anda fokus melayani pembeli. Tim kami yang membuatkan website, menjaga keamanan HTTPS, menyimpan cadangan data, membereskan error, dan membantu update rutin.</p>
        <div className={h.actions}>
          <a href="#pricing" className={h.primary}>Pilih paket Buat &amp; Kelola<span><ArrowUpRight size={20} aria-hidden="true" /></span></a>
          <a href="#examples" className={h.ghost}>Lihat contoh desain<ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
        <ul className={h.metaList}>
          <li>Mulai Rp750rb</li>
          <li>Gratis Kelola Bln ke-1</li>
          <li>Domain milik usaha</li>
        </ul>
      </div>

      <div className={h.stageCard}>
        <div className={h.stageTop}>
          <p className={h.greeting} aria-live="polite">{greetings[greeting]}</p>
          <div className={h.statusPill}><ShieldCheck size={16} aria-hidden="true" /><span>HTTPS &amp; Backup Aktif</span></div>
        </div>

        <div className={h.world}>
          <svg className={h.orbits} viewBox="0 0 720 720" fill="none" aria-hidden="true">
            <ellipse cx="360" cy="360" rx="318" ry="196" transform="rotate(-28 360 360)" stroke="var(--hero-orbit)" strokeWidth="1" />
            <ellipse cx="360" cy="360" rx="310" ry="214" transform="rotate(28 360 360)" stroke="var(--hero-orbit)" strokeWidth="1" strokeDasharray="3 8" />
          </svg>
          <button type="button" className={h.planet} data-wuus-sound="mascot" aria-label="Sapa teman studio WUUS" onClick={() => setGreeting(value => (value + 1) % greetings.length)}>
            <Image src="/images/studio/wuus-orbit-v2.webp" alt="Ilustrasi globe studio WUUS dengan orbit amber" width={960} height={960} priority sizes="(max-width:600px) 84vw, (max-width:999px) 440px, 520px" />
          </button>
        </div>

        <div className={h.stageBar}>
          <div>
            <span>Kelola mulai bulan ke-2</span>
            <strong>Rp175rb/bln · Tahunan Hemat 2 bln</strong>
          </div>
          <a href="#scope">Aturan jelas<ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
    </div>

    <div className={h.bottom}>
      <span>Melayani UMKM seluruh Indonesia · DP 50% baru dikerjakan</span>
      <a href="#services">Jelajahi fitur <ArrowDown size={16} aria-hidden="true" /></a>
    </div>
  </section>;
}

export function StudioClosing() {
  return <footer id="contact" className={s.closing} aria-labelledby="studio-contact-title">
    <div className={s.horizon} aria-hidden="true" />
    <div className={s.closingIntake}>
      <div className={s.closingIntro}>
        <h2 id="studio-contact-title">Ceritakan usaha Anda.<br /><em>Biar kami buatkan dan rawat.</em></h2>
        <p>Kirim jenis usaha atau paket yang dilirik lewat formulir di samping. Penawaran rinci beserta jadwal pengerjaan kami balas maksimal dalam 1 hari kerja.</p>
        <ul className={s.closingChecks}>
          <li><Check size={16} aria-hidden="true" /><span>DP 50% baru dikerjakan · lunas setelah hasil uji coba cocok</span></li>
          <li><Check size={16} aria-hidden="true" /><span>Paket Bulanan bebas berhenti kapan saja (kabari min. H-7)</span></li>
          <li><Check size={16} aria-hidden="true" /><span>Disarankan opsi paling hemat bila belum perlu sistem berbayar</span></li>
        </ul>
        <div className={s.closingDirect}>
          <a href={umkmGeneralInquiry()} className={s.primary} target="_blank" rel="noreferrer">Konsultasi lewat WhatsApp<ArrowUpRight size={18} aria-hidden="true" /></a>
          <a href="mailto:hallo@webuntukusaha.com?subject=Konsultasi%20Buat%20dan%20Kelola%20Website">hallo@webuntukusaha.com<ArrowUpRight size={16} aria-hidden="true" /></a>
        </div>
      </div>
      <div className={s.closingFormWrap}>
        <UmkmInquiryForm />
      </div>
    </div>
    <div className={s.footerDirectory}>
      <div><p>Jasa buat &amp; kelola website UMKM.<br />Berbasis di Jakarta, melayani seluruh Indonesia.</p><a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a></div>
      <nav aria-label="Jelajahi WUUS"><a href="#services">Layanan</a><a href="#pricing">Paket &amp; Harga</a><a href="#examples">Contoh desain</a><a href="#scope">Aturan Kelola</a><a href="#faq">Tanya jawab</a></nav>
      <nav aria-label="Informasi dan ketentuan"><Link href="/inquiries">Formulir konsultasi</Link><Link href="/syarat-ketentuan">Syarat &amp; Ketentuan</Link><Link href="/kebijakan-privasi">Kebijakan privasi</Link><Link href="/blog">Catatan &amp; artikel</Link><a href="#main">Kembali ke atas <ArrowUpRight size={14} aria-hidden="true" /></a></nav>
    </div>
    <Link href="/" className={s.wordmark} aria-label="WUUS beranda"><BrandArtwork /></Link>
    <div className={s.closingMeta}><span>© {new Date().getFullYear()} WUUS · Web Untuk Usaha</span><span>Jakarta · Melayani seluruh Indonesia</span><div><Link href="/kebijakan-privasi">Privasi</Link><Link href="/syarat-ketentuan">Ketentuan layanan</Link></div></div>
  </footer>;
}
