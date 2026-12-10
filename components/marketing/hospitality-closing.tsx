import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { BrandArtwork } from './brand-artwork';
import s from './studio-experience.module.css';

export function HospitalityClosing() {
  return <footer id="contact" className={s.closing} aria-labelledby="hospitality-footer-title">
    <div className={s.horizon} aria-hidden="true" />
    <div className={s.closingCopy}><h2 id="hospitality-footer-title">Your property.<br /><em>Presented with care.</em></h2><p>Tell us about your property and what guests need to know. We’ll start with a clear scope and a practical next step.</p><div className={s.closingActions}><a href="#review" className={s.primary}>Discuss your website <ArrowUpRight size={18} /></a><a href="mailto:hallo@webuntukusaha.com">Email WUUS <ArrowUpRight size={17} /></a></div></div>
    <div className={s.footerDirectory}><div><p>Web design and development.<br />Based in Jakarta. Working across borders.</p><a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a></div><nav aria-label="Hospitality pages"><a href="#build">Services</a><a href="#examples">Design examples</a><a href="#pricing">Pricing</a><a href="#process">Process</a><a href="#faq">FAQ</a></nav><nav aria-label="More from WUUS"><Link href="/">WUUS Indonesia <ArrowUpRight size={14} /></Link><Link href="/#examples">Business website designs</Link><Link href="/blog">Blog · English</Link><a href="#main">Back to top</a></nav></div>
    <Link href="/" className={s.wordmark} aria-label="WUUS home"><BrandArtwork /></Link>
    <div className={s.closingMeta}><span>© {new Date().getFullYear()} WUUS · Web Untuk Usaha</span><span>Jakarta, Indonesia</span><div><Link href="/hospitality/privacy">Privacy</Link><Link href="/hospitality/terms">Project terms</Link></div></div>
  </footer>;
}
