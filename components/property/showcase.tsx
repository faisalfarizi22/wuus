import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { collection, collectionCover, tourUrl } from "./collection";
import { CopyLink, TourQR } from "./actions";
import s from "./property.module.css";

export function Homes({ catalog = false }: { catalog?: boolean }) {
  const Heading = catalog ? "h2" : "h3";
  return (
    <div className={s.list}>
      {collection.map((item) => (
        <article key={item.project + item.slug}>
          <Link href={tourUrl(item)}>
            <div className={s.cover}>
              <Image src={collectionCover(item)} alt={"Fasad " + item.name} fill unoptimized />
            </div>
            <div className={s.row}>
              <Heading>{item.name}</Heading>
              <ArrowUpRight aria-hidden="true" size={20} />
            </div>
            <p>{item.label}{item.example && " · Contoh desain"}</p>
            {catalog && <p>{item.note}</p>}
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
    <section id="koleksi" className={s.showcase} aria-labelledby="judul-koleksi">
      <div className={s.inner}>
        <header>
          <h2 id="judul-koleksi">Pilih rumah untuk dijelajahi</h2>
          <Link href="/properti-3d/katalog">Buka katalog <ArrowUpRight size={17} aria-hidden="true" /></Link>
        </header>
        <Homes />
      </div>
    </section>
  );
}
