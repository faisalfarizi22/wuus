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
          <p className={p.eyebrow}>Langkah 1 · Biaya buat awal (bayar sekali · gratis kelola bulan ke-1)</p>
          <h2 id="umkm-pricing-title">Pilih paket pembuatan,<br />lalu tentukan cara perawatannya.</h2>
          <p>Semua paket sudah rapi di HP, siap dicari di Google, memakai domain usaha Anda, dan gratis kelola bulan pertama.</p>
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
                <p className={p.priceNote}>Bayar sekali di awal · Gratis Kelola Bulan ke-1</p>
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
              <p className={p.eyebrow}>Langkah 2 · Paket Perawatan Rutin (mulai bulan ke-2, atau langsung tahunan)</p>
              <h3 id="managed-care-title">Website tetap aktif, aman, dan diperbarui rutin oleh tim WUUS.</h3>
              <p className={p.careLead}>Pilih bayar ringan per bulan atau langsung tahunan agar lebih hemat—dua-duanya menjaga web siap dibuka pelanggan.</p>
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
                        : "Fleksibel · boleh berhenti asal kabari min. 7 hari sebelumnya"}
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
                          ? "Jatah 1× update ringan/bln + bonus spanduk promo setelah 6 bln beruntun"
                          : "Jatah 2× update ringan/bln + perpanjang 1 domain (.com/.id maks. Rp250rb/thn) + cek tahunan"}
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
              <h4>Keuntungan {benefitCopy.label}</h4>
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

        <aside className={p.budget} aria-label="Batas maksimal biaya awal">
          <div>
            <h3>Semua biaya dihitung jelas,<br />sebelum Anda membayar.</h3>
            <p>Bila belum punya domain (.com/.id), biayanya dicatat terpisah atas nama usaha Anda. Pekerjaan dimulai setelah biaya dan jadwal disepakati tertulis.</p>
          </div>
          <div className={p.budgetAmount}>
            <p>Batas maksimal biaya awal tahun ke-1</p>
            <strong>{rupiah(umkmInitialBudgetCeiling)}</strong>
            <p>Total buat awal plus domain tahun pertama tetap kami jaga wajar untuk UMKM.</p>
          </div>
        </aside>

        <div className={p.assurances} aria-label="Ketentuan utama layanan Buat dan Kelola">
          <p><strong>Uang muka 50% · Lunas setelah cocok</strong><span>Cek dulu web uji cobanya di HP sebelum tayang resmi.</span></p>
          <p><strong>{fairExitRules.items[0].label}</strong><span>Alamat website resmi atas nama usaha, tidak pernah kami tahan.</span></p>
          <p><strong>Masa tenggang 14 hari</strong><span>Pengingat dikirim H-7; web tetap aktif 14 hari bila telat bayar.</span></p>
        </div>

        <div className={p.terms}>
          <details>
            <summary>Aturan nama domain, perpanjangan, dan cara berhenti berlangganan<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Domain (.com/.id) didaftarkan atas nama usaha Anda. Di paket Kelola Tahunan, perpanjangan 1 domain standar (maks. Rp250rb/thn) tahun ke-2 sudah kami tanggung; di paket Bulanan dibayar setahun sekali sesuai tarif penyedia.</p>
              <p>Anda bebas berhenti setelah periode aktif selesai (kabari H-7 untuk bulanan, atau di akhir masa 12 bulan untuk tahunan) dengan membawa domain, salinan file, gambar, dan data CSV.</p>
            </div>
          </details>
          <details>
            <summary>Mana perbaikan yang gratis dan mana yang dihitung tambah fitur?<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Selama langganan aktif, perbaikan error website buatan WUUS, server, dan gembok HTTPS ditanggung gratis (ditanggapi maks. 1 hari kerja).</p>
              <p>Tambah halaman baru (mulai Rp250.000/halaman), rombak desain, atau integrasi bayar otomatis diajukan terpisah dulu sebelum dikerjakan.</p>
            </div>
          </details>
          <details>
            <summary>Batas paket, cara pembayaran &amp; saran alat gratis siap pakai<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Pembayaran awal: DP 50% lalu pelunasan 50% setelah uji coba disetujui (sudah gratis kelola bulan ke-1). Katalog terhubung ke WhatsApp, belum termasuk keranjang bayar otomatis.</p>
              <p>Bila kebutuhan Anda cukup dengan alat gratis seperti SI APIK Bank Indonesia, kami sarankan opsi paling hemat lebih dulu. <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan lengkap</Link>.</p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
