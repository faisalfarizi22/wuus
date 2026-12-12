"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { requestIdentity, submitInquiry } from "@/lib/inquiry-client";
import s from "./umkm-inquiry-form.module.css";

const FALLBACK_URL = "https://webuntukusaha.com/#belum-ada-website";

function normalizeBusinessLink(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return FALLBACK_URL;
  if (trimmed.startsWith("@") && trimmed.length > 1) {
    return `https://instagram.com/${encodeURIComponent(trimmed.slice(1))}`;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed)) return trimmed;
  if (trimmed.includes(".")) return `https://${trimmed}`;
  return FALLBACK_URL;
}

export function UmkmInquiryForm({
  heading = "Kirim kebutuhan usaha Anda",
  subheading = "Pesan Anda langsung masuk ke tim WUUS dan kami balas lewat email atau WhatsApp maksimal dalam 1 hari kerja.",
}: {
  heading?: string;
  subheading?: string;
}) {
  const [values, setValues] = useState({
    businessName: "",
    contactName: "",
    email: "",
    whatsapp: "",
    websiteLink: "",
    buildPackage: "Website Tumbuh (Rp1.750.000)",
    careCycle: "Kelola Bulanan (fleksibel H-7)",
    notes: "",
    consent: false,
    companyWebsite: "",
  });
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const submission = useRef<{ fingerprint: string; id: string } | null>(null);
  const inFlight = useRef(false);

  const update = (field: keyof typeof values, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [field]: value }));

  const buildWhatsappHref = () => {
    const lines = [
      `Halo WUUS, saya ${values.contactName || "-"} dari ${values.businessName || "usaha saya"}.`,
      `Paket: ${values.buildPackage}`,
      `Siklus kelola: ${values.careCycle}`,
      values.whatsapp ? `WhatsApp: ${values.whatsapp}` : "",
      values.notes ? `Kebutuhan: ${values.notes}` : "",
    ].filter(Boolean);
    return `https://wa.me/6281383521750?text=${encodeURIComponent(lines.join("\n"))}`;
  };

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    inFlight.current = true;
    setPending(true);
    setError("");

    const composedNotes = [
      `WhatsApp: ${values.whatsapp.trim()}`,
      `Paket Buat: ${values.buildPackage}`,
      `Rencana Kelola: ${values.careCycle}`,
      values.websiteLink.trim() ? `Tautan masukan: ${values.websiteLink.trim()}` : "Belum punya website",
      values.notes.trim() ? `Catatan: ${values.notes.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    try {
      const payload = {
        hotelName: values.businessName,
        websiteUrl: normalizeBusinessLink(values.websiteLink),
        contactName: values.contactName,
        email: values.email,
        notes: composedNotes.slice(0, 3000),
        consent: values.consent,
        companyWebsite: values.companyWebsite,
        requestType: "proposal" as const,
        source: "umkm" as const,
      };
      submission.current = requestIdentity(payload, submission.current);
      await submitInquiry({ ...payload, requestId: submission.current.id });
      setSaved(true);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Permintaan belum tersimpan. Silakan coba lagi atau lanjut lewat WhatsApp.",
      );
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  return (
    <div className={s.formCard}>
      {saved ? (
        <div className={s.success} role="status" aria-live="polite">
          <span className={s.successMark} aria-hidden="true">
            ✓
          </span>
          <h3>Permintaan konsultasi tersimpan.</h3>
          <p>
            Terima kasih, <strong>{values.contactName}</strong>. Kebutuhan{" "}
            <strong>{values.businessName}</strong> sudah masuk ke inbox WUUS
            ({values.buildPackage} · {values.careCycle}). Tim WUUS akan
            menghubungi melalui <strong>{values.email}</strong> atau WhatsApp
            maksimal dalam 1 hari kerja.
          </p>
          <div className={s.actions}>
            <a
              href={buildWhatsappHref()}
              className={s.waAlt}
              target="_blank"
              rel="noreferrer"
            >
              Lanjutkan langsung via WhatsApp <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
          <p className={s.hint}>
            Belum ada biaya apa pun sampai penawaran tertulis Anda setujui.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={pending}>
          <div className={s.formHeader}>
            <h3>{heading}</h3>
            <p>{subheading}</p>
          </div>

          <div className={s.honeypot} aria-hidden="true">
            <label htmlFor="umkm-company-hp">Kosongkan kolom ini</label>
            <input
              id="umkm-company-hp"
              name="companyWebsite"
              tabIndex={-1}
              autoComplete="off"
              value={values.companyWebsite}
              onChange={(event) => update("companyWebsite", event.target.value)}
            />
          </div>

          <div className={s.grid}>
            <div className={s.field}>
              <label htmlFor="umkm-contact-name">Nama Anda *</label>
              <input
                id="umkm-contact-name"
                name="contactName"
                required
                maxLength={120}
                autoComplete="name"
                value={values.contactName}
                onChange={(event) => update("contactName", event.target.value)}
                placeholder="Nama pemilik atau pengelola"
              />
            </div>

            <div className={s.field}>
              <label htmlFor="umkm-business-name">Nama usaha & kota *</label>
              <input
                id="umkm-business-name"
                name="hotelName"
                required
                maxLength={160}
                autoComplete="organization"
                value={values.businessName}
                onChange={(event) => update("businessName", event.target.value)}
                placeholder="Contoh: Dapur Nisa, Bandung"
              />
            </div>

            <div className={s.field}>
              <label htmlFor="umkm-whatsapp">Nomor WhatsApp aktif *</label>
              <input
                id="umkm-whatsapp"
                name="whatsapp"
                required
                type="tel"
                maxLength={32}
                autoComplete="tel"
                value={values.whatsapp}
                onChange={(event) => update("whatsapp", event.target.value)}
                placeholder="Contoh: 0812-xxxx-xxxx"
              />
            </div>

            <div className={s.field}>
              <label htmlFor="umkm-email">Email aktif *</label>
              <input
                id="umkm-email"
                name="email"
                required
                type="email"
                maxLength={254}
                autoComplete="email"
                value={values.email}
                onChange={(event) => update("email", event.target.value)}
                placeholder="nama@usahaanda.com"
              />
            </div>

            <div className={s.field}>
              <label htmlFor="umkm-build-package">Paket pembuatan awal</label>
              <select
                id="umkm-build-package"
                name="buildPackage"
                value={values.buildPackage}
                onChange={(event) => update("buildPackage", event.target.value)}
              >
                <option value="Website Mulai (Rp750.000)">Website Mulai · Rp750rb</option>
                <option value="Website Tumbuh (Rp1.750.000)">Website Tumbuh · Rp1,75jt</option>
                <option value="Sistem Satu Alur (Rp3.500.000)">Sistem Satu Alur · Rp3,5jt</option>
                <option value="Belum yakin — bantu pilihkan">Bantu pilihkan paket</option>
              </select>
            </div>

            <div className={s.field}>
              <label htmlFor="umkm-care-cycle">Rencana layanan kelola</label>
              <select
                id="umkm-care-cycle"
                name="careCycle"
                value={values.careCycle}
                onChange={(event) => update("careCycle", event.target.value)}
              >
                <option value="Kelola Bulanan (fleksibel H-7)">Bulanan · mulai Rp175rb</option>
                <option value="Kelola Tahunan (hemat 2 bulan)">Tahunan · hemat 2 bulan</option>
                <option value="Ingin diskusi dahulu">Tanya &amp; diskusi dulu</option>
              </select>
            </div>

            <div className={`${s.field} ${s.full}`}>
              <label htmlFor="umkm-link">
                Website atau Instagram usaha saat ini{" "}
                <span className={s.optional}>(opsional)</span>
              </label>
              <input
                id="umkm-link"
                name="websiteUrl"
                maxLength={500}
                value={values.websiteLink}
                onChange={(event) => update("websiteLink", event.target.value)}
                placeholder="Boleh kosong jika belum ada (atau isi @akunig / link Maps)"
              />
            </div>

            <div className={`${s.field} ${s.full}`}>
              <label htmlFor="umkm-notes">
                Ceritakan singkat kebutuhan usaha Anda{" "}
                <span className={s.optional}>(opsional)</span>
              </label>
              <textarea
                id="umkm-notes"
                name="notes"
                maxLength={2400}
                rows={3}
                value={values.notes}
                onChange={(event) => update("notes", event.target.value)}
                placeholder="Contoh: usaha katering di Bandung, butuh web katalog menu dan update harga promo tiap bulan."
              />
            </div>
          </div>

          <label className={s.consent}>
            <input
              type="checkbox"
              name="consent"
              required
              checked={values.consent}
              onChange={(event) => update("consent", event.target.checked)}
            />
            <span>
              Saya setuju data ini disimpan untuk membahas kebutuhan website usaha
              bersama WUUS sesuai{" "}
              <Link href="/kebijakan-privasi">kebijakan privasi</Link>.
            </span>
          </label>

          <div className={s.actions}>
            <button type="submit" className={s.submitBtn} disabled={pending}>
              {pending ? "Menyimpan permintaan…" : "Kirim kebutuhan konsultasi"}
            </button>
            <a
              href={buildWhatsappHref()}
              className={s.waAlt}
              target="_blank"
              rel="noreferrer"
            >
              Tanya lewat WhatsApp <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>

          {error ? (
            <div className={s.error} role="alert">
              {error}{" "}
              <a href={buildWhatsappHref()} target="_blank" rel="noreferrer">
                Kirim lewat WhatsApp
              </a>
            </div>
          ) : null}

          <p className={s.hint}>
            Belum ada biaya apa pun saat Anda mengirim formulir ini. Pekerjaan baru dimulai setelah Anda setuju dengan penawaran tertulis dari kami.
          </p>
        </form>
      )}
    </div>
  );
}
