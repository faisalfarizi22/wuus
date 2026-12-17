import Link from "next/link";
import { ArrowUpRight, Check, FileText, LayoutGrid, ListChecks, Settings, Building2 } from "lucide-react";
import { offerBuildPrice, offerExclusions, rupiah, umkmOffers, type UmkmOffer } from "@/lib/umkm-offers";
import p from "./umkm-pricing.module.css";

const presentation = {
  mulai: { Icon: FileText, highlights: ["Website satu halaman", "Hingga 10 produk atau layanan", "Tombol WhatsApp"] },
  tumbuh: { Icon: LayoutGrid, highlights: ["Hingga 5 halaman", "Katalog hingga 30 produk", "WhatsApp dan formulir kontak"] },
  alur: { Icon: ListChecks, highlights: ["Satu alur pengelolaan pesanan", "Dashboard dan pembaruan status", "Hingga 3 akun staf"] },
  custom: { Icon: Settings, highlights: [] },
  enterprise: { Icon: Building2, highlights: [] },
};

function PackageCard({ offer, detailed }: { offer: UmkmOffer; detailed: boolean }) {
  const { Icon, highlights } = presentation[offer.id as keyof typeof presentation];
  const features = [...(detailed ? offer.features : highlights)];
  if (offer.revisionRounds) {
    features.push(`Maksimal ${offer.revisionRounds} putaran revisi ${offer.id === "alur" ? "dalam cakupan yang disepakati" : "desain"}`);
  }
  if (offer.timeline) features.push(detailed ? `Estimasi ${offer.timeline}.` : `Estimasi ${offer.timeline.split(" setelah ")[0]}.`);

  return (
    <article className={p.offer} data-package={offer.id} aria-labelledby={`offer-${offer.id}`}>
      <header className={p.offerHeader}>
        <div className={p.cardIcons}>
          <Icon size={24} aria-hidden="true" />
          {offer.id === "tumbuh" && <span className={p.recommendation}>Rekomendasi</span>}
        </div>
        <h3 id={`offer-${offer.id}`}>{offer.name}</h3>
        <p className={p.subtitle}>{offer.subtitle}</p>
        {detailed && <p>{offer.description}</p>}
      </header>
      <div className={p.amount}>
        {offer.price !== null && <span>Biaya pembuatan satu kali</span>}
        <strong className={offer.price === null ? p.quote : undefined}>{offerBuildPrice(offer)}</strong>
        {offer.monthlyPrice === null ? (
          <p>Pemeliharaan sesuai cakupan dan kebutuhan infrastruktur.</p>
        ) : (
          <p>{offer.monthOneIncluded ? "Pemeliharaan mulai bulan kedua" : "Pemeliharaan"}{" "}
            <b>{offer.monthlyFrom && "mulai "}{rupiah(offer.monthlyPrice)}/bulan</b>
            {offer.monthlyFrom && ", sesuai kebutuhan."}
          </p>
        )}
      </div>
      <div className={p.actions}>
        <Link href={{ pathname: "/inquiries", query: { paket: offer.id } }} className={p.choose}>
          {offer.action}<ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>
      {features.length > 0 && <div className={p.included}>
        <ul>{features.map(line => <li key={line}><Check size={17} aria-hidden="true" /><span>{line}</span></li>)}</ul>
      </div>}
      {!features.length && !detailed && <p className={p.bespokeSummary}>{offer.description}</p>}
    </article>
  );
}

export function UmkmPricing({ detailed = false }: { detailed?: boolean }) {
  const Heading = detailed ? "h1" : "h2";

  return (
    <section id="pricing" className={p.pricing} aria-labelledby="pricing-title">
      <div className={p.heading}>
        <Heading id="pricing-title">{detailed ? "Rincian paket dan harga" : "Paket dan harga"}</Heading>
        <p>Bandingkan biaya pembuatan dan pemeliharaan sesuai kebutuhan usaha Anda.</p>
      </div>
      <div className={p.offers}>
        {umkmOffers.map(offer => <PackageCard key={offer.id} offer={offer} detailed={detailed} />)}
      </div>
      <aside id="scope" className={p.notes} aria-labelledby="pricing-notes-title">
        <h3 id="pricing-notes-title">Informasi harga</h3>
        <ul>
          <li>Biaya pembuatan dibayar satu kali. Plus, Pro, dan Ultra mencakup pemeliharaan bulan pertama.</li>
          <li>Biaya domain dan layanan pihak ketiga terpisah, kecuali tercantum dalam penawaran.</li>
          <li>Fitur tambahan serta biaya pembuatan dan pemeliharaan Custom dan Enterprise mengikuti penawaran tertulis.</li>
        </ul>
        <Link href={detailed ? "/syarat-ketentuan" : "/paket"}>
          {detailed ? "Baca syarat dan ketentuan layanan" : "Lihat rincian paket dan ketentuan layanan"} <ArrowUpRight size={18} aria-hidden="true" />
        </Link>
      </aside>
      {detailed && <div className={p.details}>
        <h2>Batas pengerjaan dan pemeliharaan</h2>
        <details>
          <summary>Apa yang termasuk dalam satu putaran revisi?</summary>
          <p>Satu putaran adalah satu kumpulan masukan yang Anda kirim sekaligus untuk desain, teks, atau fungsi yang sudah disepakati. Fitur dan modul baru memerlukan penawaran tersendiri.</p>
        </details>
        <details>
          <summary>Apa saja yang berada di luar paket standar?</summary>
          <ul>{offerExclusions.map(item => <li key={item}>{item}</li>)}</ul>
          <p>Plus dan Pro tidak mencakup dashboard admin khusus, akun staf, atau alur operasional khusus. Pada Ultra, jumlah antarmuka dan data mengikuti satu alur yang disepakati.</p>
        </details>
        <details>
          <summary>Kapan estimasi pengerjaan mulai dihitung?</summary>
          <p>Untuk Plus dan Pro, estimasi dihitung setelah materi lengkap dan desain disepakati. Untuk Ultra, estimasi dihitung setelah kebutuhan disepakati. Jadwal proyek dicantumkan dalam penawaran.</p>
        </details>
        <details>
          <summary>Apa saja yang dicakup pemeliharaan?</summary>
          <p>Cakupan hosting, pencadangan data, pembaruan keamanan, dan dukungan teknis dituliskan dalam penawaran. Untuk Enterprise, kapasitas infrastruktur, jam dukungan, dan kesepakatan tingkat layanan ditentukan sesuai kebutuhan proyek.</p>
        </details>
      </div>}
    </section>
  );
}
