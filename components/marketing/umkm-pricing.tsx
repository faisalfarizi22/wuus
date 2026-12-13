"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import {
  cycleBenefits,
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
          <p className={p.eyebrow}>Langkah 1 · Biaya buat sekali (sudah gratis Kelola Bulan ke-1)</p>
          <h2 id="umkm-pricing-title">Pilih paket pembuatan,<br />lalu tentukan perawatannya.</h2>
          <p>Semua paket sudah rapi di HP, siap terindeks Google, dan memakai nama domain usaha Anda.</p>
        </div>

        <div className={p.offers}>
          {umkmOffers.map((offer) => (
            <article className={`${p.offer} ${offer.id === "tumbuh" ? p.featured : ""}`} key={offer.id} aria-labelledby={`offer-${offer.id}`}>
              <header className={p.offerHeader}>
                <div className={p.offerLabel}>
                  <span className={p.offerNumber}>
                    {offer.managedClass === "sistem" ? "Pakai Kelola Sistem" : "Pakai Kelola Web"}
                  </span>
                  {offer.id === "tumbuh" && <span className={p.recommendation}>Paling sering dipilih</span>}
                </div>
                <h3 id={`offer-${offer.id}`}>{offer.name}</h3>
              </header>
              <p className={p.description}>{offer.description}</p>
              <div className={p.amount}>
                <p className={p.price}>{rupiah(offer.price)}</p>
                <p className={p.priceNote}>Bayar sekali · Gratis Kelola Bulan ke-1</p>
              </div>
              <ul className={p.features}>{offer.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>
              <a href="#contact" className={`${p.consultation} ${offer.id === "tumbuh" ? p.primary : ""}`}>
                Pilih {offer.name}<ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>

        <div className={p.careBlock} aria-labelledby="managed-care-title">
          <div className={p.careTop}>
            <div>
              <p className={p.eyebrow}>Langkah 2 · Paket Kelola Rutin (mulai bulan ke-2)</p>
              <h3 id="managed-care-title">Website aktif, aman HTTPS, dan dirawat rutin.</h3>
            </div>
            <div className={p.cycleToggle} role="group" aria-label="Pilih cara bayar paket kelola">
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
                        ? `Setara ${rupiah(perMonthEquivalent)}/bln · hemat ${rupiah(plan.yearlySavings)} + perpanjang domain tahun ke-2`
                        : "Fleksibel · boleh berhenti asal kabari min. H-7"}
                    </p>
                  </div>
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
                          ? "Jatah 1× update ringan/bln + bonus spanduk promo di bln ke-6"
                          : "Jatah 2× update ringan/bln + perpanjang 1 domain (.com/.id maks. Rp250rb/thn)"}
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

          <div className={p.benefitStrip} aria-live="polite">
            <div className={p.benefitTitleRow}>
              <strong>Keuntungan {benefitCopy.label}</strong>
              <span>{benefitCopy.quotaLabel}</span>
            </div>
            <ul className={p.benefitChips}>
              {benefitCopy.bullets.map((bullet) => (
                <li key={bullet}>
                  <Check size={15} aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={p.rulePair}>
            <div className={p.quotaCard}>
              <h4>{minorUpdateScope.headline}</h4>
              <div className={p.quotaNumbers}>
                <div><strong>3</strong><span>Bagian teks</span></div>
                <div><strong>5</strong><span>Harga / +2 item</span></div>
                <div><strong>3</strong><span>Tukar foto</span></div>
              </div>
              <p>{minorUpdateScope.turnaround}</p>
            </div>

            <aside className={p.budgetCard} aria-label="Patokan biaya awal tahun ke-1">
              <span>Patokan total biaya awal tahun ke-1</span>
              <strong>Maks. {rupiah(umkmInitialBudgetCeiling)}</strong>
              <p>Sudah mencakup pembuatan awal + domain baru atas nama usaha. DP 50% di awal, pelunasan 50% setelah uji coba cocok.</p>
            </aside>
          </div>
        </div>

        <div className={p.footerLinks}>
          <span>Butuh saran alat gratis seperti SI APIK lebih dulu? Kami sampaikan apa adanya.</span>
          <div>
            <a href="#scope">Cek batas Kelola &amp; Tambah Fitur</a>
            <Link href="/syarat-ketentuan">Syarat &amp; Ketentuan lengkap →</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
