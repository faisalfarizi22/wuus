import { notFound } from "next/navigation";
import { collection, collectionCover, propertyMeta, tourUrl } from "@/components/property/collection";
import { Viewer } from "@/components/property/actions";

type Props = { params: Promise<{ proyek: string; tipe: string }> };
async function resolve({ params }: Props) {
  const { proyek, tipe } = await params;
  return collection.find((p) => p.project === proyek && p.slug === tipe) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const home = await resolve(props);
  return propertyMeta(
    home.name + " · " + home.label + (home.example ? " | Contoh desain" : ""),
    home.note,
    tourUrl(home),
    home.type,
    collectionCover(home),
  );
}
export default async function Tour(props: Props) {
  const home = await resolve(props);
  return <Viewer home={home} key={home.slug} />;
}
