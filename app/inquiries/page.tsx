import Link from "next/link";
import { MarketingShell } from "@/components/marketing/shell";
import { UmkmInquiryForm } from "@/components/marketing/umkm-inquiry-form";
import s from "@/components/marketing/marketing.module.css";

export default function UmkmInquiryPage() {
  return (
    <MarketingShell language="id">
      <main id="main" className={s.container}>
        <div className={s.reviewLayout}>
          <div className="space-y-6">
            <p className={s.eyebrow}>Konsultasi Buat &amp; Kelola Website · UMKM Indonesia</p>
            <h1 className="text-4xl font-bold tracking-tight">
              Ceritakan usaha Anda, kami bantu pilihkan paket Buat &amp; Kelola yang pas.
            </h1>
            <p className={s.lead}>
              Tidak perlu paham istilah hosting atau teknis server. Isi formulir
              singkat di samping—permintaan Anda langsung tersimpan ke sistem
              kami agar kami pelajari dan balas dengan penawaran tertulis.
            </p>
            <ul className={s.reviewPoints}>
              <li>
                <span>1</span>
                <span>
                  Biaya pembuatan mulai Rp750.000 sudah termasuk Layanan Kelola
                  Bulan ke-1.
                </span>
              </li>
              <li>
                <span>2</span>
                <span>
                  Mulai bulan ke-2, pilih Kelola Bulanan yang fleksibel atau
                  Kelola Tahunan (hemat 2 bulan + gratis perpanjang 1 domain standar).
                </span>
              </li>
              <li>
                <span>3</span>
                <span>
                  Anda menerima rincian tertulis cakupan, kuota update, serta hak
                  kepemilikan domain sebelum membayar uang muka.
                </span>
              </li>
            </ul>
            <p className={s.hint}>
              Atau kirim email ke{" "}
              <a href="mailto:hallo@webuntukusaha.com">hallo@webuntukusaha.com</a> ·{" "}
              <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan</Link>.
            </p>
          </div>
          <UmkmInquiryForm />
        </div>
      </main>
    </MarketingShell>
  );
}
