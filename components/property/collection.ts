import type { Metadata } from "next";

type TourSource =
  | { view?: "legacy"; id?: never; type: number }
  | { view: "koleksi"; id: string; type: number }
  | { view: "kawasan"; id: string; cover: string; units: string[]; type?: never };

type Home = TourSource & {
  project: string;
  slug: string;
  name: string;
  label: string;
  area: string;
  note: string;
  category?: string;
  badge?: string;
  land?: string;
  beds?: number;
  baths?: number;
  floors?: number;
  interiorStyle?: string;
  cover?: string;
  style?: string;
};
export type Property = Home & ({ example: true } | { example: false; agent: `https://wa.me/${string}` });
export const collection: Property[] = [
  {
    example: true,
    project: "kawasan",
    slug: "serambi-grove",
    view: "kawasan",
    id: "serambi-grove",
    name: "Serambi Grove",
    label: "Kawasan perumahan · 12 kavling",
    area: "120 m² per kavling",
    note: "Susuri taman dan lihat fasad 12 rumah. Di A3, Anda bisa masuk hingga lantai dua dan menjelajahi teras belakang.",
    cover: "/tours/kawasan/serambi-grove/sampul.webp",
    units: ["A1", "A2", "A3", "A4", "A5", "A6", "B1", "B2", "B3", "B4", "B5", "B6"],
  },
  {
    example: true,
    project: "rumah",
    slug: "72-120",
    name: "Tipe 72/120",
    type: 72,
    label: "Bangunan 72 m² · Tanah 120 m² · 2 lantai",
    area: "72 m²",
    note: "Dua kamar tidur, ruang kerja terbuka, dan sudut baca di lantai atas.",
    view: "koleksi",
    id: "aksara",
    category: "Rumah keluarga",
    badge: "72/120",
    land: "120 m²",
    beds: 2,
    baths: 2,
    floors: 2,
    interiorStyle: "Mid-Century Modern Tropis",
    style: "Modern tropis",
    cover: "/tours/koleksi/aksara.webp",
  },
  {
    example: true,
    project: "rumah",
    slug: "72",
    name: "Tipe 72",
    type: 72,
    label: "Bangunan 72 m² · 2 lantai · Balkon",
    area: "72 m²",
    note: "Dua kamar tidur di lantai atas dan balkon pribadi di kamar utama.",
  },
  {
    example: true,
    project: "rumah",
    slug: "36-72",
    name: "Tipe 36/72",
    type: 36,
    label: "Bangunan 36 m² · Tanah 72 m² · 1 lantai",
    area: "36 m²",
    note: "Ruang tamu dengan jendela lebar dan dapur di sisi belakang.",
  },
  {
    example: true,
    project: "rumah",
    slug: "30-60",
    name: "Tipe 30/60",
    type: 30,
    label: "Bangunan 30 m² · Tanah 60 m² · 1 lantai",
    area: "30 m²",
    note: "Dua kamar tidur dan area keluarga dalam denah yang ringkas.",
  },
];
export const propertyBridge = "WUUS membantu usaha tampil dan menjual secara online, termasuk properti yang bisa dijelajahi sebelum dibangun.";
export const featuredHome = collection.find(item => item.id === "aksara")!;
export const validUnit = (item: Property, value: unknown): value is string =>
  item.view === "kawasan" && typeof value === "string" && item.units.includes(value);
export const tourTitle = (item: Property, unit?: string) =>
  item.name + " · " + (validUnit(item, unit) ? "Kavling " + unit : item.label) + (item.example ? " | Contoh desain" : "");
export const tourUrl = (item: Property, unit?: string) =>
  `/tur/${item.project}/${item.slug}` + (validUnit(item, unit) ? "?unit=" + encodeURIComponent(unit) : "");
export const collectionCover = (item: Property, unit?: string) =>
  validUnit(item, unit) ? `/tours/kawasan/${item.id}/kavling/${unit}.jpg` : item.cover ?? `/tours/${item.type}.webp`;
export const consultation = (service: "tur" | "website" | "konsultasi") =>
  "/inquiries?jenis=general&utm_source=properti-3d&utm_medium=website&utm_campaign=" + service;

export function propertyMeta(title: string, description: string, path: string, type = 72, image?: string): Metadata {
  const url = "https://webuntukusaha.com" + path;
  const images = ["https://webuntukusaha.com" + (image ?? (path.startsWith("/properti-3d") ? collectionCover(featuredHome) : "/tours/" + type + ".webp"))];
  return {
    title,
    description,
    alternates: { canonical: url },
    robots: { index: path.startsWith("/properti-3d"), follow: true },
    openGraph: { title, description, url, images, siteName: "WUUS", locale: "id_ID", type: "website" },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
