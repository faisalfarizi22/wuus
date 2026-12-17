import { MarketingShell } from "@/components/marketing/shell";
import { UmkmPricing } from "@/components/marketing/umkm-pricing";

export const metadata = {
  title: "Paket pembuatan dan perawatan website | WUUS",
  description: "Bandingkan biaya pembuatan, cakupan fitur, revisi, dan pemeliharaan bulanan untuk website atau sistem usaha Anda.",
  alternates: { canonical: "/paket" },
};

export default function PackagesPage() {
  return <MarketingShell language="id">
    <main id="main"><UmkmPricing detailed /></main>
  </MarketingShell>;
}
