"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChartNoAxesColumnIncreasing, LayoutPanelTop, PanelsTopLeft } from "lucide-react";
import { BrandArtwork } from "./brand-artwork";
import { StudioHeader } from "./studio-header";
import { offerBuildPrice, umkmConsultationPath, umkmGeneralInquiry, umkmOffers } from "@/lib/umkm-offers";
import base from "./marketing.module.css";
import s from "./studio-experience.module.css";
import h from "./studio-hero.module.css";
import panel from "./studio-panels.module.css";
import f from "./studio-footer.module.css";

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

export function StudioHero() {
  const section = useRef<HTMLElement>(null);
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
        <h1 id="studio-hero-title">Website untuk usaha Anda,<br /><span>kami buat dan kelola.</span></h1>
        <p>Website profesional untuk usaha Anda, lengkap dengan dukungan teknis dan pembaruan konten.</p>
        <div className={h.actions}>
          <Link href={umkmConsultationPath} className={h.primary}>Mulai konsultasi <span><ArrowUpRight size={22} aria-hidden="true" /></span></Link>
          <a href="#examples" className={h.price}><span><strong>Lihat contoh desain</strong></span><ArrowUpRight size={19} aria-hidden="true" /></a>
        </div>
        <p className={h.note}><strong>Mulai {offerBuildPrice(umkmOffers[0])}</strong> · Termasuk pemeliharaan bulan pertama.</p>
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
          <div className={h.planet}>
            <Image src="/images/studio/wuus-orbit-v2.webp" alt="Teman studio WUUS, globe keramik dengan orbit amber" width={960} height={960} priority sizes="(max-width:600px) 96vw, (max-width:999px) 560px, (max-width:1600px) 53vw, 780px" />
          </div>
        </div>
        <div className={h.browserTile} aria-hidden="true"><PanelsTopLeft size={36} strokeWidth={1.8} /></div>
        <div className={h.chartTile} aria-hidden="true"><ChartNoAxesColumnIncreasing size={36} strokeWidth={2.6} /></div>
        <div className={h.layoutTile} aria-hidden="true"><LayoutPanelTop size={37} strokeWidth={1.8} /></div>
        <i className={h.goldOne} aria-hidden="true" /><i className={h.goldTwo} aria-hidden="true" /><i className={h.pearlOne} aria-hidden="true" /><i className={h.pearlTwo} aria-hidden="true" />
      </div>
    </div>
  </section>;
}

export function StudioClosing() {
  return <footer id="contact" className={`${panel.panel} ${f.footer}`} aria-labelledby="studio-contact-title">
    <div className={f.invite}>
      <div>
        <h2 id="studio-contact-title">Mari diskusikan kebutuhan usaha Anda.</h2>
      </div>
      <div className={f.actions}>
        <Link href={umkmConsultationPath} className={f.primary}>Mulai konsultasi <ArrowUpRight size={18} aria-hidden="true" /></Link>
        <a href={umkmGeneralInquiry()} target="_blank" rel="noreferrer" className={f.secondary}>Tanya via WhatsApp <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
    </div>
    <div className={f.directory}>
      <div>
        <a href="#main" aria-label="WUUS, kembali ke atas"><BrandArtwork className={f.logo}/></a>
        <p>Jasa pembuatan website dan sistem bisnis untuk berbagai jenis usaha. Berbasis di Jakarta.</p>
        <a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a>
      </div>
      <nav aria-label="Jelajahi WUUS">
        <a href="#examples">Contoh desain</a><a href="#pricing">Paket dan harga</a><Link href="/paket">Rincian layanan</Link><Link href="/properti-3d">Properti 3D</Link><a href="#process">Cara kerja</a>
      </nav>
      <nav aria-label="Informasi">
        <a href="#faq">Tanya jawab</a><Link href="/inquiries">Formulir konsultasi</Link><Link href="/blog">Artikel</Link><Link href="/syarat-ketentuan">Syarat layanan</Link><Link href="/kebijakan-privasi">Kebijakan privasi</Link>
      </nav>
    </div>
    <p className={f.copyright}>© {new Date().getFullYear()} WUUS · Web Untuk Usaha</p>
  </footer>;
}
