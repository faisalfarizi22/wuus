import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { propertyBridge, collection, collectionCover, tourUrl } from "./collection";
import { CopyLink, TourQR } from "./actions";
import s from "./property.module.css";

export function Homes({ catalog = false }: { catalog?: boolean }) {
  const Heading = catalog ? "h2" : "h3";
  return (
    <div className={s.list}>
      {collection.map((item) => (
        <article key={item.project + item.slug} className={item.view === "kawasan" ? s.estate : undefined}>
          <Link href={tourUrl(item)}>
            <div className={s.cover}>
              <Image src={collectionCover(item)} alt={(item.view === "kawasan" ? "Kawasan " : "Fasad ") + item.name} fill unoptimized />
            </div>
            <div className={s.summary}>
              <div className={s.row}>
                <Heading>{item.name}</Heading>
                <ArrowUpRight aria-hidden="true" size={20} />
              </div>
              <p>{item.label}{item.example && " · Contoh desain"}</p>
              {(catalog || item.view === "kawasan") && <p>{item.note}</p>}
              {!catalog && item.view === "kawasan" && <span>Jelajahi kawasan</span>}
            </div>
          </Link>
          {catalog && (
            <div className={s.row}>
              <Link href={tourUrl(item)}>Mulai tur</Link>
              <CopyLink item={item} />
              <TourQR item={item} />
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

export function Showcase() {
  return (
    <>
    <section className={s.brief} aria-labelledby="property-benefits">
      <div className={s.inner}>
        <div>
          <h2 id="property-benefits">Dari denah ke tur virtual</h2>
          <p>{propertyBridge}</p>
        </div>
        <dl>
          <dt>Untuk pengembang dan pemilik properti</dt>
          <dd>Perlihatkan ukuran ruang dan pilihan tata letak saat rumah masih berupa denah.</dd>
          <dt>Untuk agen</dt>
          <dd>Kirim tautan tur lewat WhatsApp agar calon pembeli bisa membandingkan tipe rumah sebelum berkunjung.</dd>
          <dt>Cara kerja</dt>
          <dd>Kirim denah dan referensi material. Kami buat model 3D untuk Anda tinjau. Setelah disetujui dan dilunasi, tur siap dibagikan.</dd>
        </dl>
      </div>
    </section>
    <section id="koleksi" className={s.showcase} aria-labelledby="judul-koleksi">
      <div className={s.inner}>
        <header>
          <h2 id="judul-koleksi">Pilih tur properti</h2>
          <Link href="/properti-3d/katalog">Buka katalog <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </header>
        <Homes />
      </div>
    </section>
    </>
  );
}
