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
    project: "rumah-aksara",
    slug: "72-120",
    name: "Rumah Aksara",
    type: 72,
    label: "Tipe 72/120 · 2 lantai",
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
    project: "rumah-nara",
    slug: "dua-lantai",
    name: "Rumah Nara",
    type: 72,
    label: "Dua lantai",
    area: "72 m²",
    note: "Dua kamar tidur di lantai atas dan balkon pribadi di kamar utama.",
  },
  {
    example: true,
    project: "rumah-sela",
    slug: "36-72",
    name: "Rumah Sela",
    type: 36,
    label: "Tipe 36/72",
    area: "36 m²",
    note: "Ruang tamu dengan jendela lebar dan dapur di sisi belakang.",
  },
  {
    example: true,
    project: "rumah-sela",
    slug: "30-60",
    name: "Rumah Sela",
    type: 30,
    label: "Tipe 30/60",
    area: "30 m²",
    note: "Dua kamar tidur dan area keluarga dalam denah yang ringkas.",
  },
];
export const propertyBridge = "WUUS membantu usaha tampil dan menjual secara online, termasuk properti yang bisa dijelajahi sebelum dibangun.";
export const featuredHome = collection.find(item => item.project === "rumah-aksara")!;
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
