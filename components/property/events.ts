import { track } from "@vercel/analytics";
export type EventName =
  | "tur_dimulai"
  | "tipe_diganti"
  | "peta_dibuka"
  | "kavling_dipilih"
  | "masuk_interior"
  | "tautan_disalin"
  | "klik_kontak"
  | "formulir_berhasil";
export function record(action: EventName, source: string, type: string) {
  const data = { source, type };
  window.dispatchEvent(new CustomEvent("wuus:properti", { detail: { action, ...data } }));
  if (process.env.NODE_ENV === "production") {
    try {
      track("properti_" + action, data);
    } catch {
      /* Pengukuran tidak boleh menghalangi kontak. */
    }
  }
}
