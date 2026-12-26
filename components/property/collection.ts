import type { Metadata } from "next";

type TourSource =
  | { view?: "legacy"; id?: never }
  | { view: "koleksi"; id: string }
  | { view: "kawasan"; id: string; cover: string };

type Home = TourSource & {
  project: string;
  slug: string;
  name: string;
  type: number;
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
export const tourTitle = (item: Property) =>
  item.name + " · " + item.label + (item.example ? " | Contoh desain" : "");
export const tourUrl = (item: Property) => `/tur/${item.project}/${item.slug}`;
export const collectionCover = (item: Property) => item.cover ?? `/tours/${item.type}.webp`;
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
