"use client";
import { QRCodeSVG } from "qrcode.react";
import { QrCode } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Check, ChevronLeft, Copy, X } from "lucide-react";
import { collection, consultation, tourTitle, tourUrl, type Property } from "./collection";
import { record } from "./events";
import s from "./property.module.css";

export function Contact({
  className = s.gold,
  service,
  property,
  children,
}: {
  className?: string;
  service: "tur" | "website" | "konsultasi";
  property?: Property;
  children: string;
}) {
  const agent =
    property && !property.example
      ? property.agent +
        "?text=" +
        encodeURIComponent(
          "Saya tertarik dengan " +
            property.name +
            " " +
            property.label +
            ". Bisa saya jadwalkan kunjungan? https://webuntukusaha.com" +
            tourUrl(property),
        )
      : null;
  return (
    <a
      className={className}
      href={agent || (service === "konsultasi" && !property
        ? "https://wa.me/6281383521750?text=" + encodeURIComponent("Halo WUUS, saya ingin membahas pembuatan tur 3D untuk properti saya.")
        : consultation(service))}
      onClick={() => record("klik_kontak", agent ? "agen" : "wuus", property?.slug || service)}
    >
      {agent ? "Hubungi agen" : children}
      <ArrowUpRight size={18} />
    </a>
  );
}

export function CopyLink({ item }: { item: Property }) {
  const [status, set] = useState("");
  const manual = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (status.startsWith("http")) {
      manual.current?.showModal();
      manual.current?.querySelector("input")?.select();
      return;
    }
    if (!status) return;
    const id = setTimeout(() => set(""), 3800);
    return () => clearTimeout(id);
  }, [status]);
  async function copy() {
    const url = location.origin + tourUrl(item);
    try {
      await navigator.clipboard.writeText(url);
      set("Tersalin");
      record("tautan_disalin", item.project, item.slug);
    } catch {
      set(url);
    }
  }
  return (
    <>
      <button type="button" onClick={copy} className={s.copy} aria-label="Salin tautan tur">
        {status === "Tersalin" ? <Check size={17} /> : <Copy size={17} />}
        <span aria-live="polite">{status === "Tersalin" ? status : "Salin tautan"}</span>
      </button>
      <dialog
        ref={manual}
        className={s.dialog}
        aria-label="Salin tautan secara manual"
        onClose={() => set("")}
      >
        <button onClick={() => manual.current?.close()} aria-label="Tutup">
          <X size={18} />
        </button>
        <h3>Salin tautan</h3>
        <p>Pilih dan salin alamat tur ini.</p>
        <input aria-label="Salin secara manual" readOnly value={status} onFocus={(e) => e.target.select()} />
      </dialog>
    </>
  );
}

export function TourQR({ item }: { item: Property }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [url, setUrl] = useState("");
  return (
    <>
      <button
        type="button"
        className={s.qr}
        aria-label={"Kode QR " + item.name}
        onClick={() => {
          setUrl(location.origin + tourUrl(item));
          ref.current?.showModal();
        }}
      >
        <QrCode size={20} />
      </button>
      <dialog ref={ref} className={s.dialog} aria-label="Bagikan kode QR">
        <button onClick={() => ref.current?.close()} aria-label="Tutup kode QR">
          <X size={18} />
        </button>
        <h3>{item.name}</h3>
        <p>{item.label}</p>
        {url && <QRCodeSVG value={url} size={208} marginSize={4} level="M" />}
        <p>
          {url.includes("127.0.0.1") || url.includes("localhost")
            ? "Pratinjau lokal. Tautan ini hanya tersedia di komputer ini."
            : "Pindai untuk membuka tur di ponsel."}
        </p>
      </dialog>
    </>
  );
}

export function Viewer({ home }: { home: Property }) {
  const [item, set] = useState(home);
  const [failed, fail] = useState(false);
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    function update({ origin, source, data }: MessageEvent) {
      if (origin !== location.origin || source !== ref.current?.contentWindow || !data) return;
      const selected = collection.find((p) => p.project === home.project && p.view === home.view && p.id === home.id && p.type === data.type);
      if (!selected) return;
      if (data.tour === "change") {
        set(selected);
        const url = new URL(location.href);
        url.pathname = tourUrl(selected);
        history.replaceState(history.state, "", url);
        document.title = tourTitle(selected);
        record("tipe_diganti", selected.project, selected.slug);
      }
      if (data.tour === "start") record("tur_dimulai", selected.project, selected.slug);
      if (data.tour === "error") fail(true);
      if (data.tour === "ready") fail(false);
    }
    window.addEventListener("message", update);
    ref.current?.contentWindow?.postMessage({ action: "status" }, location.origin);
    return () => window.removeEventListener("message", update);
  }, [home]);
  return (
    <main className={s.buyer}>
      <div className={s.tools}>
        {home.example ? (
          <Link aria-label="Kembali ke katalog" href="/properti-3d/katalog">
            <ChevronLeft size={17} />
            <span>Katalog</span>
          </Link>
        ) : (
          <b>{item.name}</b>
        )}
        <CopyLink key={item.slug} item={item} />
        <Contact property={item} service="tur">
          {item.example ? "Buat tur serupa" : "Hubungi agen"}
        </Contact>
      </div>
      <iframe
        ref={ref}
        title={"Tur " + item.name + " " + item.label}
        src={home.id && home.view ? `/tours/${home.view}/index.html?id=${encodeURIComponent(home.id)}` : "/tours/index.html?type=" + home.type}
        allowFullScreen
      />
      {failed && (
        <button className={s.tryAgain} onClick={() => ref.current?.contentWindow?.location.reload()}>
          Muat ulang tur
        </button>
      )}
    </main>
  );
}

export function CloseTour({ close }: { close: () => void }) {
  return (
    <button className={s.back} onClick={close}>
      <X size={16} />
      Keluar dari tur
    </button>
  );
}
