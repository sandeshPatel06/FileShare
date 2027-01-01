import { createBrandedOgImage, OG_CARD_SIZE } from "@/lib/ogCard";

export const alt = "FileShare Engineering Resources & Practical Guides";
export const size = OG_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandedOgImage({
    eyebrow: "FILESHARE · RESOURCES",
    title: "Engineering Guides on Live Sync, Markdown & File Transfers",
    subtitle: "Actionable blueprints for remote teams & students · filesp.pages.dev/resources",
  });
}
