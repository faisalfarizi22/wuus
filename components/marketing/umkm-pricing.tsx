import Link from "next/link";
import { ArrowUpRight, Check, FileText, LayoutGrid, ListChecks, Settings, Building2 } from "lucide-react";
import { domainPriceRange, firstYearCareMonths, offerBuildPrice, offerExclusions, offerFirstYear, rupiah, umkmOffers, type UmkmOffer } from "@/lib/umkm-offers";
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
  const firstYear = offerFirstYear(offer);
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
        <strong className={offer.price === null || offer.priceFrom ? p.quote : undefined}>{offerBuildPrice(offer)}</strong>
        {offer.monthlyPrice === null ? (
          <p>Pemeliharaan sesuai cakupan dan kebutuhan infrastruktur.</p>
        ) : (
          <p>{offer.monthOneIncluded ? "Pemeliharaan mulai bulan kedua" : "Pemeliharaan"}{" "}
            <b>{offer.monthlyFrom && "mulai "}{rupiah(offer.monthlyPrice)}/bulan</b>
            {offer.monthlyFrom && ", sesuai kebutuhan."}
          </p>
        )}
        {firstYear && (
          <div className={p.yearOne}>
            <p>Kelola tahunan <b>{rupiah(firstYear.annualCare)}</b></p>
            <dl>
              <dt>Total tahun pertama dengan kelola tahunan</dt>
              <dd>{rupiah(firstYear.withAnnual)}</dd>
              {detailed && <>
                <dt>Total tahun pertama dengan kelola bulanan</dt>
                <dd>{rupiah(firstYear.withMonthly)}</dd>
              </>}
            </dl>
            <p>Biaya domain dihitung terpisah.</p>
          </div>
        )}
      </div>
      <div className={p.actions}>
        <Link href={{ pathname: "/inquiries", query: { jenis: "quote", paket: offer.id } }} className={p.choose}>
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
        <p>Bandingkan paket, lalu minta penawaran untuk paket yang Anda minati.</p>
      </div>
      <div className={p.offers}>
        {umkmOffers.map(offer => <PackageCard key={offer.id} offer={offer} detailed={detailed} />)}
      </div>
      <aside id="scope" className={p.notes} aria-labelledby="pricing-notes-title">
        <h3 id="pricing-notes-title">Informasi harga</h3>
        <ul>
          <li><strong>Uang muka (DP) 50%</strong> dari biaya pembuatan dibayar sebelum pengerjaan. Pelunasan setelah hasil uji coba disetujui dan sebelum tayang resmi.</li>
          <li><strong>Kelola tahunan</strong> untuk Plus, Pro, dan Ultra menutup bulan ke-2 hingga ke-12 dengan biaya setara {firstYearCareMonths.annual} bulan. Bulan pertama sudah termasuk biaya pembuatan.</li>
          <li><strong>Domain .com atau .id</strong> diperkirakan {domainPriceRange} untuk nama standar. Harga pendaftaran dan perpanjangan mengikuti penyedia dan tercantum dalam penawaran.</li>
          <li>Total tahun pertama mencakup pembuatan dan pemeliharaan. Domain dan layanan pihak ketiga dihitung terpisah. Total Custom dan Enterprise mengikuti penawaran tertulis.</li>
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
          <ul>
            <li>Pengelolaan hosting dan sertifikat SSL agar website tetap dapat diakses melalui HTTPS.</li>
            <li>Pencadangan data, pembaruan keamanan, dan dukungan untuk gangguan teknis pada bagian yang kami buat.</li>
            <li>Pembaruan konten sesuai cakupan dalam penawaran. Halaman, fitur, dan integrasi baru ditawarkan terpisah.</li>
          </ul>
          <p>Kapasitas hosting, jadwal pencadangan, batas pembaruan konten, dan cakupan bantuan dituliskan dalam penawaran. Untuk Enterprise, jam dukungan dan ketentuan layanan disesuaikan dengan kebutuhan proyek.</p>
        </details>
        <details>
          <summary>Bagaimana biaya setelah tahun pertama?</summary>
          <p>Anda dapat melanjutkan dengan biaya bulanan yang tercantum. Biaya kelola tahunan berikutnya dan perpanjangan domain dicantumkan dalam penawaran perpanjangan.</p>
        </details>
      </div>}
    </section>
  );
}
