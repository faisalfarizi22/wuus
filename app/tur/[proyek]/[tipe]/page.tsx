import { notFound } from "next/navigation";
import { collection, collectionCover, propertyMeta, tourTitle, tourUrl, validUnit } from "@/components/property/collection";
import { Viewer } from "@/components/property/actions";

type Props = {
  params: Promise<{ proyek: string; tipe: string }>;
  searchParams: Promise<{ unit?: string | string[] }>;
};
async function resolve({ params, searchParams }: Props) {
  const { proyek, tipe } = await params;
  const home = collection.find((p) => p.project === proyek && p.slug === tipe) ?? notFound();
  if (home.view !== "kawasan") return { home };
  const { unit } = await searchParams;
  // Unknown or duplicate parameters open the site map without reflecting arbitrary input.
  return { home, unit: validUnit(home, unit) ? unit : undefined, showMap: unit !== undefined && !validUnit(home, unit) };
}
export async function generateMetadata(props: Props) {
  const { home, unit } = await resolve(props);
  const description = unit && unit !== "A3"
    ? `Lihat fasad kavling ${unit} di ${home.name}, jelajahi taman, lalu masuk ke rumah contoh A3.`
    : home.note;
  return propertyMeta(
    tourTitle(home, unit),
    description,
    tourUrl(home, unit),
    home.type,
    collectionCover(home, unit),
  );
}
export default async function Tour(props: Props) {
  const { home, unit, showMap } = await resolve(props);
  return <Viewer home={home} initialUnit={unit} showMap={showMap} key={tourUrl(home, unit)} />;
}
