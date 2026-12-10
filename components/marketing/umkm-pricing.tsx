"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import {
  cycleBenefits,
  fairExitRules,
  managedPlans,
  minorUpdateScope,
  rupiah,
  umkmInitialBudgetCeiling,
  umkmInquiry,
  umkmOffers,
  type ManagedCycle,
} from "@/lib/umkm-offers";
import s from "./marketing.module.css";
import p from "./umkm-pricing.module.css";

export function UmkmPricing() {
  const [cycle, setCycle] = useState<ManagedCycle>("monthly");
  const benefitCopy = cycleBenefits[cycle];

  return (
    <section id="pricing" className={`${s.section} ${p.pricing}`} aria-labelledby="umkm-pricing-title">
      <div className={s.container}>
        <div className={`${s.sectionHead} ${p.heading}`}>
          <p className={p.eyebrow}>Langkah 1 · Biaya pembuatan awal (sekali di awal · termasuk Kelola Bulan ke-1)</p>
          <h2 id="umkm-pricing-title">Pilih paket pembuatan.<br />Lanjut dirawat tiap bulan atau tahun.</h2>
          <p>Semua paket sudah mencakup pengerjaan awal, koneksi domain atas nama usaha Anda, SSL/HTTPS aktif, serta Layanan Kelola Bulan ke-1 tanpa biaya tambahan.</p>
        </div>

        <div className={p.offers}>
          {umkmOffers.map((offer) => (
            <article className={`${p.offer} ${offer.id === "tumbuh" ? p.featured : ""}`} key={offer.id} aria-labelledby={`offer-${offer.id}`}>
              <header className={p.offerHeader}>
                <div className={p.offerLabel}>
                  <span className={p.offerNumber}>
                    {offer.managedClass === "sistem" ? "Kelola Sistem" : "Kelola Web"}
                  </span>
                  {offer.id === "tumbuh" && <span className={p.recommendation}>Paling diminati UMKM</span>}
                </div>
                <h3 id={`offer-${offer.id}`}>{offer.name}</h3>
              </header>
              <p className={p.description}>{offer.description}</p>
              <div className={p.amount}>
                <p className={p.price}>{rupiah(offer.price)}</p>
                <p className={p.priceNote}>Sekali bayar · Termasuk Kelola Bulan ke-1</p>
              </div>
              <ul className={p.features}>{offer.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              <a href="#contact" className={`${p.consultation} ${offer.id === "tumbuh" ? p.primary : ""}`}>
                Konsultasi {offer.name}<ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>

        <div className={p.careBlock} aria-labelledby="managed-care-title">
          <div className={p.careTop}>
            <div>
              <p className={p.eyebrow}>Langkah 2 · Paket Kelola Berkelanjutan (mulai Bulan ke-2 / atau tahunan di muka)</p>
              <h3 id="managed-care-title">Server, SSL, backup, perbaikan bug &amp; update ringan dirawat WUUS.</h3>
              <p className={p.careLead}>Pilih pembayaran bulanan yang ringan di kas atau tahunan yang hemat 2 bulan. Keduanya menjaga website tetap hidup dan cepat.</p>
            </div>
            <div className={p.cycleToggle} role="group" aria-label="Pilih siklus pembayaran layanan kelola">
              <button
                type="button"
                aria-pressed={cycle === "monthly"}
                onClick={() => setCycle("monthly")}
              >
                Bayar Bulanan
              </button>
              <button
                type="button"
                aria-pressed={cycle === "yearly"}
                onClick={() => setCycle("yearly")}
              >
                Bayar Tahunan <span className={p.saveTag}>Hemat 2 bln</span>
              </button>
            </div>
          </div>

          <div className={p.careGrid}>
            {managedPlans.map((plan) => {
              const displayPrice = cycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
              const perMonthEquivalent = Math.round(plan.yearlyPrice / 12);
              const matchingOffer = plan.id === "web" ? umkmOffers[1] : umkmOffers[2];
              return (
                <article key={plan.id} className={`${p.careCard} ${plan.id === "web" ? p.carePrimary : ""}`}>
                  <div className={p.careMeta}>
                    <h4>{plan.name}</h4>
                    <span>{plan.forPackages}</span>
                  </div>
                  <div className={p.carePriceRow}>
                    <strong className={p.carePrice}>
                      {rupiah(displayPrice)}
                      <span>{cycle === "monthly" ? "/bulan" : "/tahun"}</span>
                    </strong>
                    <p className={p.careCycleNote}>
                      {cycle === "yearly"
                        ? `Setara ~${rupiah(perMonthEquivalent)}/bln · hemat ${rupiah(plan.yearlySavings)} + perpanjang domain tahun ke-2`
                        : "Tanpa kontrak panjang · boleh berhenti dengan kabar H-7"}
                    </p>
                  </div>
                  <p className={p.careSummary}>{plan.summary}</p>
                  <ul className={p.careList}>
                    {plan.coreCare.map((item) => (
                      <li key={item}>
                        <Check size={16} aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                    <li>
                      <Check size={16} aria-hidden="true" />
                      <span>
                        {cycle === "monthly"
                          ? "Kuota 1× update ringan/bulan + bonus penyegaran banner promo setelah aktif 6 bulan beruntun"
                          : "Kuota 2× update ringan/bulan + perpanjangan 1 domain (.com/.id maks. Rp250rb/thn) + 1× audit tahunan"}
                      </span>
                    </li>
                  </ul>
                  <a
                    href={umkmInquiry(matchingOffer, cycle)}
                    className={p.careLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Tanya {plan.name} ({cycle === "monthly" ? "Bulanan" : "Tahunan"})
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </article>
              );
            })}
          </div>

          <div className={p.benefitBox} aria-live="polite">
            <div className={p.benefitHeader}>
              <p className={p.eyebrow}>{benefitCopy.quotaLabel}</p>
              <h4>Keuntungan memilih {benefitCopy.label}</h4>
              <p>{benefitCopy.tagline}</p>
            </div>
            <ul className={p.benefitPoints}>
              {benefitCopy.bullets.map((bullet) => (
                <li key={bullet}>
                  <Check size={16} aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={p.quotaDetail}>
            <div>
              <h4>{minorUpdateScope.headline}</h4>
              <p>{minorUpdateScope.turnaround}</p>
            </div>
            <ul>
              {minorUpdateScope.included.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className={p.quotaFootnote}>{minorUpdateScope.excludedNote}</p>
          </div>
        </div>

        <aside className={p.budget} aria-label="Batas total biaya awal">
          <div>
            <h3>Rincian lengkap,<br />sebelum Anda membayar.</h3>
            <p>Jika usaha belum memiliki alamat domain (.com / .id), biaya registrasinya dirinci terpisah pada penawaran atas nama usaha Anda. Pekerjaan tidak dimulai sebelum total biaya dan jadwalnya disetujui tertulis.</p>
          </div>
          <div className={p.budgetAmount}>
            <p>Plafon total awal tahun ke-1</p>
            <strong>{rupiah(umkmInitialBudgetCeiling)}</strong>
            <p>Sudah menjaga total pembuatan awal + biaya domain/wajib tahun ke-1 tetap terukur dan terjangkau untuk UMKM.</p>
          </div>
        </aside>

        <div className={p.assurances} aria-label="Ketentuan utama layanan Buat dan Kelola">
          <p><strong>50% DP · 50% pasca pratinjau</strong><span>Anda periksa tampilannya dulu sebelum tayang penuh.</span></p>
          <p><strong>{fairExitRules.items[0].label}</strong><span>Alamat website resmi tercatat untuk usaha Anda, bebas dibawa keluar.</span></p>
          <p><strong>Masa tenggang 14 hari</strong><span>Pengingat H-7, web tetap aktif 14 hari jika terlambat, arsip 45 hari.</span></p>
        </div>

        <div className={p.terms}>
          <details>
            <summary>Domain, perpanjangan &amp; hak keluar tanpa ikatan (Fair Exit)<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Domain didaftarkan atas nama usaha Anda. Pada Paket Tahunan, perpanjangan 1 domain standar (.com/.id maks. Rp250.000/tahun) mulai tahun ke-2 sudah termasuk dalam paket kelola. Pada Paket Bulanan, perpanjangan domain dibayarkan langsung saat jatuh tempo tahunan sesuai tarif registrar resmi.</p>
              <p>Anda bebas berhenti berlangganan kelola kapan saja setelah menyelesaikan kewajiban periode berjalan (beritahu H-7 untuk bulanan atau di akhir kontrak 12 bulan untuk tahunan). WUUS menyerahkan kendali domain serta ekspor file statis dan aset konten (+ ekspor CSV untuk Sistem Satu Alur).</p>
            </div>
          </details>
          <details>
            <summary>Kapan perbaikan bug gratis vs kapan tambah fitur berbayar<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Selama langganan kelola aktif, semua perbaikan kesalahan fungsi (bug) pada kode yang dibuat WUUS dan pemeliharaan server/SSL ditanggung penuh tanpa biaya tambahan (target respons hari kerja ≤ 1 hari kerja).</p>
              <p>Penambahan halaman baru (mulai Rp250.000/halaman), perubahan desain menyeluruh, alur kerja baru, atau integrasi berbayar pihak ketiga diajukan lewat penawaran tambahan (Change Request) tertulis lebih dahulu sebelum dikerjakan.</p>
            </div>
          </details>
          <details>
            <summary>Batas paket, pembayaran &amp; alat siap pakai<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Uang muka 50% dibayarkan sebelum pengerjaan, pelunasan 50% setelah pratinjau disetujui tertulis sebelum tayang (sudah mencakup Kelola Bulan ke-1). Katalog standar menggunakan WhatsApp untuk pesanan; keranjang bayar otomatis atau akuntansi/ERP penuh di luar cakupan standar.</p>
              <p>Jika kebutuhan usaha Anda cukup dibantu alat gratis siap pakai seperti SI APIK Bank Indonesia atau formulir sederhana, kami akan menyarankannya secara jujur. <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan lengkap</Link>.</p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
