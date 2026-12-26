"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { BrandArtwork } from "./brand-artwork";
import { StudioSound } from "./studio-sound";
import { umkmConsultationPath } from "@/lib/umkm-offers";
import s from "./studio-header.module.css";

const links = [
  { label: "Layanan", id: "services" },
  { label: "Contoh desain", id: "examples" },
  { label: "Cara kerja", id: "process" },
  { label: "Paket dan harga", id: "pricing" },
] as const;
const englishLinks = [{label:"Examples",id:"examples"},{label:"Services",id:"build"},{label:"Pricing",id:"pricing"},{label:"Process",id:"process"}];

const consultation = "https://wa.me/6281383521750?text=" + encodeURIComponent(
  "Halo WUUS, saya ingin membahas website usaha.\nJenis usaha:\nKota:\nKebutuhan:",
);

export function StudioHeader({ night, onToggleNight, language = "id" }: { night: boolean; onToggleNight: () => void; language?: "id" | "en" }) {
  const en = language === "en";
  const pageLinks = en ? englishLinks : links;
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState("");
  const header = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Observe a reading band below the header, rather than updating on every scroll frame.
    const sections = pageLinks.map(link => document.getElementById(link.id)).filter((node): node is HTMLElement => Boolean(node));
    const contact = document.getElementById(en ? "review" : "contact");
    const hero = document.querySelector("main > section");
    const targets = [...sections, ...(contact ? [contact] : []), ...(hero ? [hero] : [])];
    const update = () => {
      const readingLine = 170;
      const positions = targets.map(node => ({ node, rect: node.getBoundingClientRect() }));
      const current = positions.find(({ rect }) => rect.top <= readingLine && rect.bottom > readingLine)
        ?? positions.find(({ rect }) => rect.top >= readingLine && rect.top < window.innerHeight * .5);
      if (current) setActive(pageLinks.some(link => link.id === current.node.id) ? current.node.id : "");
    };
    const observer = new IntersectionObserver(update, { rootMargin: "-104px 0px -55% 0px", threshold: [0, .25, .6, 1] });
    targets.forEach(node => observer.observe(node));
    const hashChanged = () => {
      const id = window.location.hash.slice(1);
      if (pageLinks.some(link => link.id === id)) setActive(id);
      else if (id === "main" || id === "contact" || id === "review") setActive("");
    };
    update();
    window.addEventListener("hashchange", hashChanged);
    // A smooth anchor scroll can settle between observer thresholds.
    // Reconcile once it stops, without adding a per-frame scroll handler.
    window.addEventListener("scrollend", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("hashchange", hashChanged);
      window.removeEventListener("scrollend", update);
    };
  }, [pageLinks, en]);

  useEffect(() => {
    const dismissOutside = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (!header.current?.contains(event.target)) setMenu(false);
    };
    // The mobile panel is a disclosure, not a modal: normal page Tab order stays available.
    const desktop = window.matchMedia("(min-width: 1000px)");
    const resize = () => { if (desktop.matches) setMenu(false); };
    document.addEventListener("pointerdown", dismissOutside);
    desktop.addEventListener("change", resize);
    return () => { document.removeEventListener("pointerdown", dismissOutside); desktop.removeEventListener("change", resize); };
  }, []);

  function followSection(id: string) {
    setActive(id);
    setMenu(false);
    // A chosen link leads into the content; only Escape/dismissal returns to the menu trigger.
    if (menu) window.requestAnimationFrame(() => {
      const target = document.getElementById(id);
      if (!target) return;
      const temporaryTabStop = !target.hasAttribute("tabindex");
      if (temporaryTabStop) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      if (temporaryTabStop) target.addEventListener("blur", () => target.removeAttribute("tabindex"), { once: true });
    });
  }

  return <header ref={header} className={s.header} data-tone={night ? "night" : "day"} onKeyDown={event => {
    if (event.key !== "Escape") return;
    if (menu) {
      setMenu(false);
      menuButton.current?.focus();
    } else return;
    event.stopPropagation();
  }}>
    <a href="#main" className={s.skip}>Lewati ke konten</a>
    <div className={s.bar}>
      <a href={en ? "/" : "#main"} className={s.brand} aria-label="WUUS — beranda"><BrandArtwork className={s.brandArtwork} /></a>
      <nav className={s.nav} aria-label="Navigasi utama">
        <ul>{pageLinks.map(link => <li key={link.id}><a href={`#${link.id}`} aria-current={active === link.id ? "location" : undefined} onClick={() => followSection(link.id)}>{link.label}</a></li>)}{!en && <li><Link prefetch={false} href="/properti-3d" onClick={() => setMenu(false)}>Properti 3D</Link></li>}</ul>
        {en ? <a href="#review" className={s.consult} onClick={() => followSection("review")}>Let’s talk <ArrowUpRight size={16} aria-hidden="true" /></a>
          : <Link href={umkmConsultationPath} className={s.consult}>Mulai konsultasi <ArrowUpRight size={16} aria-hidden="true" /></Link>}
      </nav>
      <div className={s.actions}>{en ? <Link className={s.audienceLink} href="/" lang="id">Indonesia<ArrowUpRight size={12} aria-hidden="true" /></Link> : null}
        <div className={s.tools} aria-label="Suasana tampilan">
          <StudioSound compact />
          <button type="button" className={s.iconButton} aria-pressed={night} aria-label={night ? "Aktifkan tampilan siang" : "Aktifkan tampilan malam"} title={night ? "Tampilan siang" : "Tampilan malam"} onClick={onToggleNight}>
            {night ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
            <span className={s.tooltip} aria-hidden="true">{night ? "Tampilan siang" : "Tampilan malam"}</span>
          </button>
        </div>
        <button ref={menuButton} type="button" className={`${s.iconButton} ${s.menuButton}`} aria-expanded={menu} aria-controls="studio-mobile-menu" aria-label={menu ? "Tutup navigasi" : "Buka navigasi"} onClick={() => setMenu(value => !value)}>
          {menu ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
        </button>
      </div>
    </div>
    {menu ? <div id="studio-mobile-menu" className={s.mobileMenu}>
      <nav aria-label="Navigasi utama di ponsel"><ul>{(en ? [...pageLinks,{label:"FAQ",id:"faq"}] : [...links,{label:"Tanya jawab",id:"faq"}]).map(link => <li key={link.id}><a href={`#${link.id}`} aria-current={active === link.id ? "location" : undefined} onClick={() => followSection(link.id)}>{link.label}<ArrowUpRight size={16} aria-hidden="true" /></a></li>)}{!en && <li><Link prefetch={false} href="/properti-3d" onClick={() => setMenu(false)}>Properti 3D</Link></li>}</ul></nav>
      {en ? <a href={consultation} className={s.mobileConsult} onClick={() => setMenu(false)}>Chat on WhatsApp <ArrowUpRight size={17} aria-hidden="true" /></a>
        : <Link href={umkmConsultationPath} className={s.mobileConsult} onClick={() => setMenu(false)}>Mulai konsultasi <ArrowUpRight size={17} aria-hidden="true" /></Link>}
      <div className={s.mobileAudience}>
        <span>{en ? "WUUS · International hospitality (paused)" : "WUUS · Buat & Kelola Website UMKM"}</span>
        {en ? <Link href="/" lang="id" onClick={() => setMenu(false)}>Beranda · Indonesia <ArrowUpRight size={14} aria-hidden="true" /></Link> : <Link href="/syarat-ketentuan" onClick={() => setMenu(false)}>Syarat &amp; Ketentuan <ArrowUpRight size={14} aria-hidden="true" /></Link>}
        <Link href="/blog" lang="en" onClick={() => setMenu(false)}>Artikel &amp; catatan <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
    </div> : null}
  </header>;
}
