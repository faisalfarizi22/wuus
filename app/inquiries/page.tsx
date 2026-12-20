import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import { UmkmInquiryForm } from "@/components/marketing/umkm-inquiry-form";
import { INTAKE_LABELS, type IntakeMode } from "@/lib/inquiry";
import { umkmOffers } from "@/lib/umkm-offers";
import s from "@/components/marketing/marketing.module.css";
import form from "@/components/marketing/umkm-inquiry-form.module.css";

const paths: { mode: IntakeMode; description: string }[] = [
  { mode: "solution", description: "Ceritakan bagaimana usaha Anda berjalan dan apa yang ingin diperbaiki." },
  { mode: "quote", description: "Ajukan penawaran untuk paket yang Anda minati." },
  { mode: "general", description: "Tanyakan layanan, biaya, atau hal lain kepada kami." },
];

export default async function UmkmInquiryPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { paket, jenis, utm_source, utm_medium, utm_campaign } = await searchParams;
  const attribution = Object.fromEntries(Object.entries({ utm_source, utm_medium, utm_campaign })
    .flatMap(([key, value]) => typeof value === 'string' && value ? [[key, value.slice(0, 100)]] : []));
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
                  <strong>{INTAKE_LABELS[path.mode]}</strong>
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
            initialPackage={initialPackage}
          />
        </div>
      </main>
    </MarketingShell>
  );
}
