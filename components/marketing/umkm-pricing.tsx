"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Check, FileText, LayoutGrid, ListChecks } from "lucide-react";
import {
  cycleBenefits, managedPlans, minorUpdateScope, rupiah, umkmInitialBudgetCeiling,
  umkmInquiry, umkmOffers, type ManagedCycle,
} from "@/lib/umkm-offers";
import p from "./umkm-pricing.module.css";

const presentation = {
  mulai: {
    Icon: FileText,
    brief: "Untuk usaha yang ingin punya website pertama.",
    highlights: ["1 halaman, hingga 10 produk atau layanan", "Tombol WhatsApp dan peta lokasi", "Pengaturan dasar agar mudah dibaca Google", "1 kali revisi sebelum tayang"],
  },
  tumbuh: {
    Icon: LayoutGrid,
    brief: "Untuk usaha yang butuh katalog dan beberapa halaman.",
    highlights: ["Hingga 5 halaman", "Hingga 20 produk terhubung ke WhatsApp", "Katalog, galeri dan halaman kontak", "2 kali revisi sebelum tayang"],
  },
  alur: {
    Icon: ListChecks,
    brief: "Untuk tim yang ingin merapikan pencatatan pesanan.",
    highlights: ["1 alur pesanan dari masuk hingga selesai", "Hingga 3 akun staf", "Unduh data pesanan dalam format CSV", "Uji coba bersama dan panduan tim", "2 kali revisi", "Perawatan data pesanan pada bulan pertama"],
  },
};

export function UmkmPricing({ detailed = false }: { detailed?: boolean }) {
  const [cycle, setCycle] = useState<ManagedCycle>("monthly");
  const annual = cycle === "yearly";
  const Title = detailed ? "h1" : "h2";

  return <section id="pricing" className={p.pricing} aria-labelledby="pricing-title">
    <div className={p.heading}>
      <div>
        <Title id="pricing-title">{detailed ? "Rincian paket dan harga" : "Paket dan harga"}</Title>
        <p>Semua paket mencakup pembuatan dan perawatan bulan pertama.</p>
      </div>
      <div className={p.cycle} role="group" aria-label="Pilih periode pembayaran perawatan">
        <button type="button" aria-pressed={!annual} onClick={() => setCycle("monthly")}>Bulanan</button>
        <button type="button" aria-pressed={annual} onClick={() => setCycle("yearly")}>Tahunan</button>
      </div>
    </div>

    <div className={p.offers}>
      {umkmOffers.map(offer => {
        const plan = managedPlans.find(item => item.id === offer.managedClass)!;
        const { Icon, brief, highlights } = presentation[offer.id as keyof typeof presentation];
        return <article key={offer.id} className={p.offer} data-package={offer.id}>
          <header className={p.offerHeader}>
            <Icon size={24} aria-hidden="true" />
            <h3>{offer.name}</h3>
            <p>{brief}</p>
          </header>
          <div className={p.amount}>
            <span>Biaya pembuatan</span>
            <strong>{rupiah(offer.price)}</strong>
            <p>{annual ? "Perawatan tahunan" : "Perawatan mulai bulan kedua"} <b>{rupiah(annual ? plan.yearlyPrice : plan.monthlyPrice)}/{annual ? "tahun" : "bulan"}</b></p>
          </div>
          <div className={p.actions}>
            <Link href={{ pathname: "/inquiries", query: { paket: offer.id, periode: cycle } }} className={p.choose}>
              Pilih {offer.name} <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
            {detailed && <a className={p.chat} href={umkmInquiry(offer, cycle)} target="_blank" rel="noreferrer">Tanya via WhatsApp</a>}
          </div>
          <div className={p.included}>
            <h4>Yang Anda dapatkan</h4>
            <ul>{(detailed ? offer.features : highlights).map(line => <li key={line}>
              <Check size={17} aria-hidden="true" /><span>{line}</span>
            </li>)}</ul>
          </div>
        </article>;
      })}
    </div>
    <div id="scope" className={p.notes}>
      <p aria-live="polite">{annual
        ? "Perawatan tahunan dibayar di muka. Harganya setara 10 bulan tarif bulanan dan mencakup dua pembaruan ringan per bulan."
        : "Biaya perawatan bulanan mulai berlaku pada bulan kedua dan mencakup satu pembaruan ringan per bulan."}
        {" "}Biaya domain tahun pertama terpisah.</p>
      {detailed ? <Link href="/#pricing">Kembali ke beranda</Link> :
        <Link href="/paket">Bandingkan isi paket <ArrowUpRight size={18} aria-hidden="true" /></Link>}
    </div>
    <p className={p.custom}>Butuh website atau sistem dengan fitur lain? <Link href="/inquiries">Diskusikan proyek Anda <ArrowUpRight size={16} aria-hidden="true" /></Link></p>
    {detailed && <div className={p.details}>
      <h2>Cakupan perawatan</h2>
      <div className={p.columns}>{managedPlans.map(plan => <div key={plan.id}>
        <h3>{plan.name}</h3>
        <p>{plan.forPackages}</p>
        <strong>{rupiah(plan.monthlyPrice)}/bulan atau {rupiah(plan.yearlyPrice)}/tahun</strong>
        <ul>{plan.coreCare.map(line => <li key={line}>{line}</li>)}</ul>
      </div>)}</div>
      <h2>Bulanan atau tahunan?</h2>
      <div className={p.columns}>{Object.values(cycleBenefits).map(benefit => <div key={benefit.label}>
        <h3>{benefit.label}</h3>
        <ul>{benefit.bullets.map(line => <li key={line}>{line}</li>)}</ul>
      </div>)}</div>
      <h2>Biaya dan ketentuan</h2>
      <details><summary>Berapa biaya awal dan kapan saya membayar?</summary>
        <p>Biaya pembuatan dan domain tahun pertama maksimal {rupiah(umkmInitialBudgetCeiling)}. Perawatan setelah bulan pertama dihitung terpisah. Kami kirim penawaran tertulis sebelum Anda membayar uang muka 50%. Sisanya dibayar setelah Anda menyetujui pratinjau.</p>
      </details>
      <details><summary>Apa saja yang bisa diperbarui?</summary>
        <ul>{minorUpdateScope.included.map(line => <li key={line}>{line}</li>)}</ul>
        <p>Kirim dalam satu pesan WhatsApp atau email. Kami kerjakan dalam 1–3 hari kerja. Jatah yang tidak dipakai akan habis pada akhir bulan.</p>
      </details>
      <details><summary>Kapan ada biaya tambahan?</summary>
        <p>Kami menangani gangguan teknis pada website buatan WUUS selama langganan aktif. Kami menanggapi laporan dalam satu hari kerja. Halaman baru mulai Rp250.000. Fitur baru, pembayaran otomatis, atau perubahan desain menyeluruh perlu penawaran terpisah.</p>
      </details>
      <details><summary>Bagaimana jika saya berhenti atau terlambat membayar?</summary>
        <p>Untuk paket bulanan, beri tahu kami minimal tujuh hari sebelum tagihan berikutnya. Paket tahunan berakhir setelah 12 bulan. Domain tetap atas nama usaha Anda. Kami serahkan salinan file, gambar, dan data pesanan jika ada.</p>
        <p>Jika tagihan terlambat, website tetap aktif selama 14 hari. Kami simpan cadangan data hingga hari ke-45.</p>
      </details>
      <Link href="/syarat-ketentuan">Baca syarat layanan lengkap <ArrowUpRight size={17} aria-hidden="true"/></Link>
    </div>}
  </section>;
}
