import { Story } from "@/components/property/story";
import { Pricing } from "@/components/property/pricing";
import { Showcase } from "@/components/property/showcase";
import { propertyMeta } from "@/components/property/collection";

export const metadata = propertyMeta(
  "Tur Virtual 3D dan Website Properti | WUUS",
  "Ubah denah menjadi tur rumah 3D yang bisa dibagikan lewat WhatsApp. Jelajahi contoh desain dan lihat biaya pembuatan tur serta website properti.",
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
