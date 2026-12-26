"use client";

import { useRef, useState, type FormEvent } from "react";
import { record } from "@/components/property/events";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { type IntakeDetails, type IntakeMode } from "@/lib/inquiry";
import { requestIdentity, submitInquiry } from "@/lib/inquiry-client";
import { offerBuildPrice, umkmGeneralInquiry, umkmOffers } from "@/lib/umkm-offers";
import s from "./umkm-inquiry-form.module.css";

const prompts = [
  { name: "situation", label: "Bagaimana prosesnya saat ini?", placeholder: "Misalnya, pesanan dicatat dari chat WhatsApp.", required: true },
  { name: "problem", label: "Apa kendala utamanya?", required: true },
  { name: "impact", label: "Apa dampaknya bagi usaha Anda?", required: false },
  { name: "goal", label: "Apa yang ingin Anda capai?", required: true },
] as const;

const description: Record<IntakeMode, string> = {
  solution: "Ceritakan kondisi usaha Anda agar kami bisa membahas pilihan yang sesuai.",
  quote: "Pilih paket dan ceritakan kebutuhan Anda untuk kami tinjau.",
  general: "Kirim pertanyaan Anda ke tim WUUS.",
};

export function UmkmInquiryForm({ mode, initialPackage, propertyService }: {
  mode: IntakeMode;
  propertyService?: string;
  initialPackage?: string;
}) {
  const tourInquiry = mode === "general" && propertyService === "tur";
  const submitLabel = mode === "quote" ? "Ajukan penawaran"
    : mode === "general" && !tourInquiry ? "Kirim pertanyaan" : "Kirim permintaan konsultasi";
  const [packageId, setPackageId] = useState(initialPackage ?? "");
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [pending, setPending] = useState(false);
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");
  const submission = useRef<{ fingerprint: string; id: string } | null>(null);
  const inFlight = useRef(false);
  const offer = umkmOffers.find(item => item.id === packageId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const fields = new FormData(event.currentTarget);
    const get = (name: string) => String(fields.get(name) ?? "").trim();
    const whatsapp = channel === "whatsapp" ? get("contact") : "";
    let intake: IntakeDetails;
    if (mode === "solution") {
      intake = { mode, whatsapp, situation: get("situation"), problem: get("problem"), impact: get("impact"), goal: get("goal") };
    } else if (mode === "quote") {
      if (!offer) {
        setError("Pilih paket yang ingin Anda ajukan.");
        return;
      }
      intake = { mode, whatsapp, packageId: offer.id, message: get("message") };
    } else {
      intake = { mode, whatsapp, message: get("message") };
    }
    const budget = get("budget");
    if (budget) intake.budget = budget;
    const params = new URLSearchParams(window.location.search);
    const attribution = Object.fromEntries(["source", "medium", "campaign"].flatMap(key => {
      const value = params.get("utm_" + key)?.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 100);
      return value ? [[key, value]] : [];
    }));
    if (Object.keys(attribution).length) intake.attribution = attribution;

    const payload = {
      source: "umkm" as const,
      hotelName: get("hotelName"),
      contactName: get("contactName"),
      email: channel === "email" ? get("contact") : "",
      companyWebsite: get("companyWebsite"),
      consent: fields.has("consent"),
      intake,
    };
    inFlight.current = true;
    setPending(true);
    setError("");
    try {
      submission.current = requestIdentity(payload, submission.current);
      setReference(await submitInquiry({ ...payload, requestId: submission.current.id }));
      if (propertyService) record("formulir_berhasil", "properti-3d", propertyService);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Permintaan belum tersimpan. Silakan coba lagi.");
    } finally {
      setPending(false);
      inFlight.current = false;
    }
  }

  return (
    <div className={s.formCard}>
      {reference ? (
        <div className={s.success} role="status">
          <span className={s.successMark} aria-hidden="true">✓</span>
          <h2>Permintaan Anda sudah kami terima</h2>
          <p>Kami akan menghubungi Anda melalui {channel === "email" ? "email" : "WhatsApp"}.</p>
          <p className={s.reference}>Nomor referensi <strong>{reference}</strong></p>
          <a href={`https://wa.me/6281383521750?text=${encodeURIComponent(`Halo WUUS, saya ingin membahas permintaan dengan nomor referensi ${reference}.`)}`} target="_blank" rel="noreferrer">
            Lanjutkan lewat WhatsApp <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <Link href="/">Kembali ke beranda <ArrowUpRight size={14} aria-hidden="true" /></Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} aria-busy={pending}>
          {!tourInquiry && <div className={s.formHeader}>
            <h2>{mode === "solution" ? "Ceritakan kebutuhan Anda" : mode === "quote" ? "Ajukan penawaran paket" : "Apa yang ingin Anda tanyakan?"}</h2>
            <p>{description[mode]}</p>
          </div>}
          <fieldset disabled={pending} className={s.fields}>
            <div className={s.honeypot} aria-hidden="true">
              <label>Kosongkan kolom ini<input name="companyWebsite" tabIndex={-1} autoComplete="off" /></label>
            </div>
            <div className={s.grid}>
              {mode === "quote" && (
                <div className={`${s.field} ${s.full}`}>
                  <label htmlFor="intake-package">Paket</label>
                  <select id="intake-package" required value={packageId} onChange={event => setPackageId(event.target.value)}>
                    <option value="">Pilih paket</option>
                    {umkmOffers.map(item => <option key={item.id} value={item.id}>{item.name} · {offerBuildPrice(item)}</option>)}
                  </select>
                  {offer && (
                    <div className={s.offerSummary}>
                      <strong>{offer.name} · {offerBuildPrice(offer)}</strong>
                      <p>{offer.description}</p>
                      {offer.features.length > 0 && <ul>{offer.features.map(feature => <li key={feature}>{feature}</li>)}</ul>}
                      <Link href="/paket">Lihat rincian dan batasan paket <ArrowUpRight size={14} aria-hidden="true" /></Link>
                    </div>
                  )}
                </div>
              )}
              {mode === "solution" ? prompts.map(prompt => (
                <div key={prompt.name} className={s.field}>
                  <label htmlFor={`intake-${prompt.name}`}>{prompt.label}{!prompt.required && <span className={s.optional}> (opsional)</span>}</label>
                  <textarea id={`intake-${prompt.name}`} name={prompt.name} rows={2} maxLength={500} required={prompt.required} placeholder={"placeholder" in prompt ? prompt.placeholder : undefined} />
                </div>
              )) : (
                <div className={`${s.field} ${s.full}`}>
                  <label htmlFor="intake-message">{tourInquiry ? "Ceritakan proyek Anda" : mode === "quote" ? "Ringkasan kebutuhan" : "Pertanyaan Anda"}</label>
                  <textarea id="intake-message" name="message"
                    defaultValue={propertyService && mode === "general" ? "Saya ingin berkonsultasi tentang " + (propertyService === "website" ? "website properti 3D" : "tur properti 3D") + ". " : undefined} rows={3} maxLength={1200} required />
                </div>
              )}
              <div className={`${s.field} ${mode === "general" ? s.full : ""}`}>
                <label htmlFor="intake-name">Nama Anda</label>
                <input id="intake-name" name="contactName" autoComplete="name" maxLength={120} required />
              </div>
              {mode !== "general" && (
                <div className={s.field}>
                  <label htmlFor="intake-business">Nama usaha <span className={s.optional}>(opsional)</span></label>
                  <input id="intake-business" name="hotelName" autoComplete="organization" maxLength={160} />
                </div>
              )}
              <div className={s.field}>
                <label htmlFor="intake-channel">Cara menghubungi Anda</label>
                <select id="intake-channel" value={channel} onChange={event => setChannel(event.target.value === "whatsapp" ? "whatsapp" : "email")}>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp</option>
                </select>
              </div>
              <div className={s.field}>
                <label htmlFor="intake-contact">{channel === "email" ? "Alamat email" : "Nomor WhatsApp"}</label>
                <input key={channel} id="intake-contact" name="contact" type={channel === "email" ? "email" : "tel"} autoComplete={channel === "email" ? "email" : "tel"} maxLength={channel === "email" ? 254 : 32} required />
              </div>
              {mode !== "general" && <div className={s.field}>
                <label htmlFor="intake-budget">Kisaran anggaran <span className={s.optional}>(opsional)</span></label>
                <input id="intake-budget" name="budget" maxLength={100} placeholder="Misalnya, Rp1–2 juta" />
              </div>}
            </div>

            <label className={s.consent}>
              <input type="checkbox" name="consent" required />
              <span>Saya setuju WUUS menyimpan data ini untuk menanggapi permintaan saya sesuai <Link href="/kebijakan-privasi">kebijakan privasi</Link>.</span>
            </label>
            <div className={s.actions}>
              <button type="submit" className={s.submitBtn}>
                {pending ? "Mengirim…" : submitLabel}
              </button>
              <a href={umkmGeneralInquiry()} className={s.waAlt} target="_blank" rel="noreferrer">Tanya lewat WhatsApp <ArrowUpRight size={16} aria-hidden="true" /></a>
            </div>
          </fieldset>
          {error && <p className={s.error} role="alert">{error}</p>}
        </form>
      )}
    </div>
  );
}
