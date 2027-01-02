import Link from "next/link";
import { BrandArtwork } from "@/components/marketing/brand-artwork";
import { ArrowLeft } from "lucide-react";
import { propertyMeta } from "@/components/property/collection";
import { Homes } from "@/components/property/showcase";
import s from "@/components/property/property.module.css";

export const metadata = propertyMeta(
  "Katalog tur properti 3D | WUUS",
  "Jelajahi kawasan Serambi Grove dan contoh rumah satu atau dua lantai. Lihat denah dan bagikan tautan tur.",
  "/properti-3d/katalog",
);

export default function Catalog() {
  return (
    <main className={s.catalog}>
      <nav>
        <Link href="/" aria-label="Beranda WUUS" className={s.wordmark}>
          <BrandArtwork />
        </Link>
        <Link href="/properti-3d">
          <ArrowLeft size={17} />
          Properti 3D
        </Link>
      </nav>
      <div className={s.inner}>
        <h1>Katalog tur properti 3D</h1>
        <Homes catalog />
      </div>
    </main>
  );
}
