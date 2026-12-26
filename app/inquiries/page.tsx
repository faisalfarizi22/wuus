import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import { UmkmInquiryForm } from "@/components/marketing/umkm-inquiry-form";
import type { IntakeMode } from "@/lib/inquiry";
import { umkmOffers } from "@/lib/umkm-offers";
import s from "@/components/marketing/marketing.module.css";
import form from "@/components/marketing/umkm-inquiry-form.module.css";

const paths: { mode: IntakeMode; label: string; description: string }[] = [
  { mode: "solution", label: "Konsultasi kebutuhan", description: "Ceritakan apa yang ingin Anda buat atau perbaiki." },
  { mode: "quote", label: "Minta penawaran", description: "Untuk Anda yang sudah punya paket pilihan." },
  { mode: "general", label: "Ajukan pertanyaan", description: "Tanyakan layanan, biaya, atau hal lain." },
];

export default async function UmkmInquiryPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { paket, jenis, utm_source, utm_medium, utm_campaign } = await searchParams;
  const attribution = Object.fromEntries(Object.entries({ utm_source, utm_medium, utm_campaign })
    .flatMap(([key, value]) => typeof value === 'string' && value ? [[key, value.slice(0, 100)]] : []));
  const service = utm_source === "properti-3d" && typeof utm_campaign === "string" && ["tur","website","konsultasi"].includes(utm_campaign) ? utm_campaign : undefined;
  const initialPackage = umkmOffers.find(offer => offer.id === paket)?.id;
  const mode = paths.find(path => path.mode === jenis)?.mode ?? (initialPackage ? "quote" : "solution");
  return (
    <MarketingShell language="id">
      <main id="main" className={`${s.container} ${s.reviewMain}`}>
        <div className={s.reviewLayout}>
          <div className="space-y-6">
            <h1 className="text-4xl font-bold tracking-tight">Hubungi WUUS</h1>
            <nav className={form.modes} aria-label="Jenis permintaan">
              {paths.map(path => (
                <Link key={path.mode} href={{ pathname: "/inquiries", query: { ...attribution, jenis: path.mode, ...(path.mode === "quote" && initialPackage ? { paket: initialPackage } : {}) } }}
                  aria-current={mode === path.mode ? "page" : undefined}>
                  <strong>{path.label}</strong>
                  <span>{path.description}</span>
                </Link>
              ))}
            </nav>
            <p className={s.hint}>
              Atau email ke{" "}
              <a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a> ·{" "}
              <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan</Link>.
            </p>
          </div>
          <UmkmInquiryForm
            key={`${mode}-${initialPackage ?? ""}`}
            mode={mode}
            propertyService={service}
            initialPackage={initialPackage}
          />
        </div>
      </main>
    </MarketingShell>
  );
}
