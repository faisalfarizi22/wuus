import Link from "next/link";
import { Box, PanelsTopLeft, Check, Plus } from "lucide-react";
import { Contact } from "./actions";
import p from "../marketing/umkm-pricing.module.css";
import a from "../marketing/studio-audit.module.css";
import panel from "../marketing/studio-panels.module.css";
import f from "../marketing/studio-footer.module.css";
import { BrandArtwork } from "../marketing/brand-artwork";
import s from "./property.module.css";

const faqs = [
  [
    "Apa saja yang perlu saya siapkan?",
    "Kirim denah lengkap dengan ukuran, gambar tampak depan, dan referensi material yang boleh Anda gunakan. Kami akan memeriksanya sebelum menyusun penawaran.",
  ],
  [
    "Bagaimana proses pembayarannya?",
    "Setelah menyepakati penawaran, Anda membayar uang muka 50% sebelum pengerjaan dimulai. Kami mengirim pratinjau terbatas untuk ditinjau. Tim WUUS menerbitkan tur secara manual setelah persetujuan tertulis dan pelunasan.",
  ],
  [
    "Bagaimana jika saya membayar tahunan?",
    "Untuk bulan ke-2 sampai ke-12, Anda cukup membayar tarif 10 bulan. Biaya pengelolaan untuk periode ini mulai dari Rp990.000 untuk tur tipe pertama, mulai dari Rp490.000 untuk tipe kedua yang memenuhi syarat, atau mulai dari Rp2.490.000 untuk website.",
  ],
  [
    "Siapa yang menerima pertanyaan pembeli?",
    "Di halaman tur proyek Anda, pembeli langsung menghubungi agen yang Anda tunjuk. Pada contoh desain, tombol konsultasi terhubung ke WUUS.",
  ],
];
const offers = [
  {
    service: "tur",
    theme: "mulai",
    icon: Box,
    title: "Tur 3D",
    subtitle: "Bagikan tur lewat tautan, tanpa perlu membuat website.",
    price: "Rp999.000",
    size: "per model satu lantai hingga 36 m²",
    monthly: "Rp99.000 per tipe",
    action: "Minta penawaran tur",
    features: [
      "Tautan tur dan kode QR untuk dibagikan",
      "Tombol kontak langsung ke agen proyek",
      "Biaya penayangan bulan pertama sudah termasuk",
    ],
  },
  {
    service: "website",
    theme: "tumbuh",
    icon: PanelsTopLeft,
    title: "Website Properti 3D",
    subtitle: "Tampilkan informasi proyek dan tur rumah di website Anda.",
    price: "Rp3.999.000",
    size: "per website, termasuk penayangan tipe pertama",
    monthly: "Rp249.000",
    action: "Minta penawaran website",
    features: [
      "Halaman proyek dengan tur 3D",
      "Informasi tipe rumah dan kontak agen",
      "Domain dan layanan pihak ketiga dihitung terpisah",
    ],
  },
] as const;

export function Pricing() {
  return (
    <>
      <div className={s.sale} id="harga">
        <section aria-labelledby="paket" className={p.pricing}>
          <div className={p.heading}>
            <h2 id="paket">Paket dan harga</h2>
            <p>Untuk rumah bertingkat seperti Rumah Nara, kami menghitung biaya setelah memeriksa denah.</p>
          </div>
          <div className={p.offers}>
            {offers.map(
              ({ service, theme, icon: Icon, title, subtitle, price, size, monthly, action, features }) => (
                <article key={service} className={p.offer} data-package={theme}>
                  <header className={p.offerHeader}>
                    <div className={p.cardIcons}>
                      <Icon size={30} aria-hidden="true" />
                    </div>
                    <h3>{title}</h3>
                    <p className={p.subtitle}>{subtitle}</p>
                  </header>
                  <div className={p.amount}>
                    <span>Biaya pembuatan mulai dari</span>
                    <strong>{price}</strong>
                    <p>{size}</p>
                    <p>
                      Sejak bulan kedua, mulai dari <b>{monthly} per bulan</b>.
                    </p>
                  </div>
                  <div className={p.actions}>
                    <Contact service={service} className={p.choose}>
                      {action}
                    </Contact>
                  </div>
                  <div className={p.included}>
                    <ul>
                      {features.map((feature) => (
                        <li key={feature}>
                          <Check size={17} aria-hidden="true" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ),
            )}
          </div>
          <div className={s.table}>
            <table>
              <caption>Biaya tur berdasarkan luas bangunan</caption>
              <thead>
                <tr>
                  <th>Luas bangunan</th>
                  <th>Biaya per model</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Satu lantai sampai 36 m²</td>
                  <td>Mulai dari Rp999.000</td>
                </tr>
                <tr>
                  <td>Lebih dari 36 m² dan kurang dari 45 m²</td>
                  <td>Sesuai hasil pemeriksaan denah</td>
                </tr>
                <tr>
                  <td>Satu lantai 45–60 m²</td>
                  <td>Mulai dari Rp1.499.000</td>
                </tr>
                <tr>
                  <td>Di atas 60 m² atau rumah bertingkat</td>
                  <td>Estimasi terpisah setelah pemeriksaan denah</td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td>Tur Kawasan 3D</td>
                  <td>Model terpisah untuk menampilkan jalan, fasilitas, dan posisi rumah.
                    Biaya ditentukan setelah kami meninjau denah kawasan.</td>
                </tr>
              </tfoot>
            </table>

            <p>
              <b>Tipe kedua dalam satu proyek</b> mulai dari Rp999.000 untuk pembuatan dan mulai dari Rp49.000
              per bulan sejak bulan kedua jika gaya fasad, material, dan perabot dapat digunakan bersama.
            </p>
            <p>Pilihan tahunan mencakup bulan ke-2 hingga ke-12 dengan tarif 10 bulan.</p>
          </div>
        </section>
        <section className={a.faq} id="pertanyaan" aria-labelledby="faq-properti">
          <h2 id="faq-properti">Pertanyaan yang sering diajukan</h2>
          <div>
            {faqs.map(([q, answer]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={19} aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
      <div className={s.closing} id="kontak">
        <footer className={`${panel.panel} ${f.footer}`}>
          <div className={f.invite}>
            <div>
              <h2>Sudah punya denah?</h2>
              <p>Kirim denah Anda untuk mendapatkan estimasi biaya dan waktu pengerjaan.</p>
            </div>
            <div className={f.actions}>
              <Contact className={f.primary} service="konsultasi">
                Diskusikan lewat WhatsApp
              </Contact>
            </div>
          </div>
          <div className={f.directory}>
            <div>
              <Link href="/" aria-label="Beranda WUUS">
                <BrandArtwork className={f.logo} />
              </Link>
              <p>Jasa pembuatan website dan sistem bisnis. Berbasis di Jakarta.</p>
            </div>
            <nav aria-label="Properti 3D">
              <a href="#main">Kembali ke tur ↑</a>
              <Link href="/properti-3d/katalog">Katalog rumah</Link>
              <a href="#harga">Paket dan harga</a>
            </nav>
            <nav aria-label="WUUS">
              <Link href="/">Beranda WUUS</Link>
              <Link href="/#examples">Contoh desain website</Link>
              <a href="#pertanyaan">Pertanyaan umum</a>
            </nav>
          </div>
        </footer>
      </div>
    </>
  );
}
