"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, LayoutGrid, PanelsTopLeft } from "lucide-react";
import { conceptCatalog } from "@/lib/concept-catalog";
import s from "./concept-showcase.module.css";

const categories = ["Semua", "Kuliner", "Jasa", "Produk", "Pendidikan"] as const;

export function ConceptShowcase() {
  const [category, setCategory] = useState<(typeof categories)[number]>("Semua");
  const [selectedSlug, setSelectedSlug] = useState<string>(conceptCatalog[0].slug);
  const [showGrid, setShowGrid] = useState(false);

  const visibleItems =
    category === "Semua"
      ? conceptCatalog
      : conceptCatalog.filter((item) => item.category === category);

  const activeItem =
    visibleItems.find((item) => item.slug === selectedSlug) ?? visibleItems[0];
  const activeIndex = visibleItems.findIndex((item) => item.slug === activeItem.slug) + 1;

  function chooseCategory(next: (typeof categories)[number]) {
    setCategory(next);
    const matching =
      next === "Semua"
        ? conceptCatalog
        : conceptCatalog.filter((item) => item.category === next);
    if (!matching.some((item) => item.slug === selectedSlug) && matching[0]) {
      setSelectedSlug(matching[0].slug);
    }
  }

  return (
    <section id="examples" className={s.showcase} aria-labelledby="design-catalog-title">
      <div className={s.shell}>
        <div className={s.header}>
          <div>
            <p className={s.eyebrow}>Contoh Desain Interaktif</p>
            <h2 id="design-catalog-title">Lihat tampilan website<br />sesuai jenis usaha Anda.</h2>
          </div>
          <button
            type="button"
            className={s.viewToggle}
            aria-pressed={showGrid}
            onClick={() => setShowGrid((prev) => !prev)}
          >
            {showGrid ? <PanelsTopLeft size={16} aria-hidden="true" /> : <LayoutGrid size={16} aria-hidden="true" />}
            <span>{showGrid ? "Mode pratinjau" : "Lihat semua 8"}</span>
          </button>
        </div>

        <div className={s.filters} role="group" aria-label="Saring contoh berdasarkan jenis usaha">
          {categories.map((cat) => {
            const count =
              cat === "Semua"
                ? conceptCatalog.length
                : conceptCatalog.filter((item) => item.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={category === cat}
                onClick={() => chooseCategory(cat)}
              >
                {cat} <span>{count}</span>
              </button>
            );
          })}
        </div>

        {showGrid ? (
          <div className={s.grid}>
            {visibleItems.map((item) => (
              <article key={item.slug} className={s.gridCard}>
                <Link href={`/contoh/${item.slug}`} className={s.gridThumb}>
                  <Image
                    src={`/images/concepts/${item.slug}/preview-v2.webp`}
                    alt={`Contoh website ${item.name}`}
                    fill
                    sizes="(max-width:760px) 92vw, 340px"
                  />
                </Link>
                <div className={s.gridBody}>
                  <span className={s.packageBadge}>{item.packageTag}</span>
                  <h3>{item.name}</h3>
                  <p>{item.description}</p>
                  <Link href={`/contoh/${item.slug}`} className={s.gridLink}>
                    Buka contoh <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className={s.stage}>
            <div className={s.tabList} role="tablist" aria-label="Pilih contoh usaha">
              {visibleItems.map((item, idx) => {
                const isSelected = item.slug === activeItem.slug;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={isSelected ? s.activeTab : undefined}
                    onClick={() => setSelectedSlug(item.slug)}
                  >
                    <span className={s.tabIndex}>{String(idx + 1).padStart(2, "0")}</span>
                    <span className={s.tabCopy}>
                      <strong>{item.name}</strong>
                      <small>{item.category}</small>
                    </span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            <div className={s.previewBox} role="tabpanel" aria-label={`Pratinjau ${activeItem.name}`}>
              <div className={s.browserBar} aria-hidden="true">
                <span className={s.dots}><i /><i /><i /></span>
                <span>{activeItem.slug}.webuntukusaha.com</span>
                <span className={s.counter}>{String(activeIndex).padStart(2, "0")} / {String(visibleItems.length).padStart(2, "0")}</span>
              </div>
              <div className={s.imageFrame}>
                <Image
                  key={activeItem.slug}
                  src={`/images/concepts/${activeItem.slug}/preview-v2.webp`}
                  alt={`Tampilan website ${activeItem.name}`}
                  fill
                  sizes="(max-width:860px) 92vw, 680px"
                />
              </div>
              <div className={s.previewFooter}>
                <div>
                  <span className={s.packageBadge}>{activeItem.packageTag}</span>
                  <h3>{activeItem.name}</h3>
                  <p>{activeItem.description}</p>
                </div>
                <Link href={`/contoh/${activeItem.slug}`} className={s.openDemo}>
                  Coba demo interaktif <ArrowUpRight size={17} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}

        <p className={s.footnote}>Semua contoh usaha di atas adalah simulasi desain WUUS (bukan proyek klien nyata).</p>
      </div>
    </section>
  );
}
