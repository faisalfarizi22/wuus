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
          <p className={p.eyebrow}>Langkah 1 · Biaya pembuatan awal (bayar sekali · sudah termasuk biaya kelola bulan ke-1)</p>
          <h2 id="umkm-pricing-title">Pilih paket pembuatan,<br />lalu tentukan cara perawatannya.</h2>
          <p>Semua paket sudah langsung rapi di layar HP, mudah dicari di Google, memakai nama domain usaha Anda, dan gratis biaya kelola pada bulan pertama.</p>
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
              <p className={p.eyebrow}>Langkah 2 · Paket Perawatan Rutin (mulai bulan ke-2, atau langsung pilih tahunan)</p>
              <h3 id="managed-care-title">Website tetap aktif, aman, dan diperbarui rutin oleh tim WUUS.</h3>
              <p className={p.careLead}>Mau bayar ringan per bulan atau langsung per tahun agar lebih hemat, dua-duanya menjaga website Anda selalu siap dilihat pelanggan.</p>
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
                        ? `Sekitar ${rupiah(perMonthEquivalent)}/bln · hemat ${rupiah(plan.yearlySavings)} + perpanjang domain tahun berikutnya`
                        : "Tidak mengikat jangka panjang · boleh berhenti asal kabari 7 hari sebelumnya"}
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
                          ? "Jatah 1× update ringan tiap bulan + bonus pembaruan spanduk promo setelah 6 bulan beruntun"
                          : "Jatah 2× update ringan tiap bulan + perpanjangan 1 domain (.com/.id maks. Rp250rb/thn) + cek tahunan"}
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
            <p>Kalau usaha belum punya alamat website (.com atau .id), harga beli nama domainnya kami cantumkan terpisah atas nama usaha Anda. Kami tidak mulai bekerja sebelum Anda menyetujui biaya dan jadwalnya secara tertulis.</p>
          </div>
          <div className={p.budgetAmount}>
            <p>Batas maksimal biaya awal tahun ke-1</p>
            <strong>{rupiah(umkmInitialBudgetCeiling)}</strong>
            <p>Total biaya pembuatan di awal plus kebutuhan domain tahun pertama kami jaga tetap wajar dan terjangkau untuk UMKM.</p>
          </div>
        </aside>

        <div className={p.assurances} aria-label="Ketentuan utama layanan Buat dan Kelola">
          <p><strong>Uang muka 50% · Lunas setelah cocok</strong><span>Anda cek dulu hasil website uji cobanya sebelum tayang resmi.</span></p>
          <p><strong>{fairExitRules.items[0].label}</strong><span>Alamat website resmi atas nama usaha Anda, tidak kami tahan.</span></p>
          <p><strong>Masa tenggang 14 hari</strong><span>Diingatkan 7 hari sebelum jatuh tempo; web tetap hidup 14 hari jika telat bayar.</span></p>
        </div>

        <div className={p.terms}>
          <details>
            <summary>Aturan nama domain, perpanjangan, dan cara berhenti berlangganan<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Nama domain (.com / .id) didaftarkan memakai data usaha Anda. Untuk paket Kelola Tahunan, biaya perpanjangan 1 domain standar (maks. Rp250.000/tahun) mulai tahun berikutnya sudah kami tanggung. Untuk paket Kelola Bulanan, perpanjangan domain dibayarkan setahun sekali sesuai tarif resmi penyedia domain.</p>
              <p>Anda bebas berhenti berlangganan kelola kapan saja setelah masa aktif yang sudah dibayar selesai (kabari minimal 7 hari sebelum tagihan bulanan berikutnya, atau di akhir tahun untuk paket tahunan). Anda tetap membawa nama domainnya, plus menerima salinan file dan gambar website (+ data tabel Excel/CSV untuk Sistem Satu Alur).</p>
            </div>
          </details>
          <details>
            <summary>Mana perbaikan yang gratis dan mana yang dihitung tambah fitur?<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Selama langganan kelola aktif, perbaikan jika ada error pada website buatan WUUS, urusan server, serta keamanan gembok HTTPS kami bereskan tanpa biaya tambahan (balasan maks. 1 hari kerja).</p>
              <p>Jika nanti Anda ingin menambah halaman baru (mulai Rp250.000/halaman), merombak total desain, menambah alur kerja baru, atau menyambung fitur pembayaran otomatis, kami hitungkan penawaran terpisah lebih dahulu sebelum dikerjakan.</p>
            </div>
          </details>
          <details>
            <summary>Batas paket, cara pembayaran &amp; saran alat gratis siap pakai<span aria-hidden="true" className={p.disclosureMark}>+</span></summary>
            <div className={p.termContent}>
              <p>Pembuatan awal menggunakan uang muka (DP) 50% di awal dan pelunasan 50% setelah hasil uji coba Anda setujui sebelum tayang resmi (sudah termasuk gratis kelola bulan ke-1). Katalog produk memakai pesan WhatsApp ke nomor Anda, belum termasuk keranjang bayar otomatis di dalam web.</p>
              <p>Jika kebutuhan pencatatan usaha Anda sebenarnya sudah cukup memakai alat gratis seperti SI APIK Bank Indonesia atau formulir sederhana, kami akan menyarankan opsi yang paling hemat lebih dulu. <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan lengkap</Link>.</p>
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
