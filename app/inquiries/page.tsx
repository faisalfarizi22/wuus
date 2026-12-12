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
              Ceritakan usaha Anda, biar kami bantu pilihkan paket Buat &amp; Kelola yang pas.
            </h1>
            <p className={s.lead}>
              Tidak perlu paham urusan hosting atau teknis server. Cukup isi
              formulir singkat di samping—catatan Anda langsung tersimpan ke
              tim kami untuk kami pelajari dan balas dengan rincian penawaran
              tertulis.
            </p>
            <ul className={s.reviewPoints}>
              <li>
                <span>1</span>
                <span>
                  Biaya pembuatan mulai Rp750.000 sudah termasuk gratis layanan
                  kelola bulan ke-1.
                </span>
              </li>
              <li>
                <span>2</span>
                <span>
                  Mulai bulan ke-2, tinggal pilih Kelola Bulanan yang ringan di
                  kas atau Kelola Tahunan (hemat 2 bulan + gratis perpanjangan
                  domain tahun berikutnya).
                </span>
              </li>
              <li>
                <span>3</span>
                <span>
                  Anda menerima rincian tertulis biaya, jatah update, serta hak
                  kepemilikan nama domain sebelum membayar uang muka.
                </span>
              </li>
            </ul>
            <p className={s.hint}>
              Atau email ke{" "}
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
