import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import { UmkmInquiryForm } from "@/components/marketing/umkm-inquiry-form";
import s from "@/components/marketing/marketing.module.css";

export default async function UmkmInquiryPage({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { paket, periode } = await searchParams;
  return (
    <MarketingShell language="id">
      <main id="main" className={`${s.container} ${s.reviewMain}`}>
        <div className={s.reviewLayout}>
          <div className="space-y-6">
            <h1 className="text-4xl font-bold tracking-tight">Ceritakan usaha Anda</h1>
            <p className={s.lead}>
              Ceritakan apa yang ingin Anda buat atau perbaiki. Kami akan menghubungi Anda untuk membahas kebutuhannya.
            </p>
            <p><Link className="underline" href="/paket">Bandingkan paket</Link></p>
            <p className={s.hint}>
              Atau email ke{" "}
              <a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a> ·{" "}
              <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan</Link>.
            </p>
          </div>
          <UmkmInquiryForm
            key={JSON.stringify([paket, periode])}
            initialPackage={typeof paket === "string" ? paket : undefined}
            initialCycle={typeof periode === "string" ? periode : undefined}
          />
        </div>
      </main>
    </MarketingShell>
  );
}
