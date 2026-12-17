import type { Metadata } from "next";
import { KineticGallery } from "@/components/marketing/kinetic-gallery";
import { MarketingShell } from "@/components/marketing/shell";

export const metadata: Metadata = {
  title: "Contoh Desain Website untuk Usaha | WUUS",
  description: "Jelajahi contoh desain website WUUS untuk usaha kuliner, jasa, produk, dan pendidikan.",
  alternates: { canonical: "/contoh" },
};

export default function ExamplesPage() {
  return (
    <MarketingShell language="id">
      <main id="main"><KineticGallery fullCatalog /></main>
    </MarketingShell>
  );
}
