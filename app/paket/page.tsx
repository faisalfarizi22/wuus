import { MarketingShell } from "@/components/marketing/shell";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";

export const metadata = {
  title: "Paket pembuatan dan perawatan website | WUUS",
  description: "Bandingkan biaya, jumlah halaman, revisi, dan pilihan perawatan bulanan atau tahunan untuk website usaha Anda.",
  alternates: { canonical: "/paket" },
};

export default function PackagesPage() {
  return <MarketingShell language="id">
    <main id="main"><UmkmPricing detailed /></main>
  </MarketingShell>;
}
