import { Story } from "@/components/property/story";
import { Pricing } from "@/components/property/pricing";
import { Showcase } from "@/components/property/showcase";
import { propertyMeta } from "@/components/property/collection";

export const metadata = propertyMeta(
  "Properti 3D | WUUS",
  "Jelajahi rumah satu dan dua lantai dalam tur 3D interaktif, dari fasad hingga ruang keluarga dan kamar tidur.",
  "/properti-3d",
);
export default function PropertyPage() {
  return (
    <Story>
      <Showcase />
      <Pricing />
    </Story>
  );
}
