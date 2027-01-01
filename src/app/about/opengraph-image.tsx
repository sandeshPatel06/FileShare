import { createBrandedOgImage, OG_CARD_SIZE } from "@/lib/ogCard";

export const alt = "About FileShare: Architecture, Privacy & Engineering Mission";
export const size = OG_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandedOgImage({
    eyebrow: "FILESHARE · ABOUT",
    title: "Zero-Login Real-Time Collaboration by SHP Technology",
    subtitle: "Hybrid database sync, S3 cloud vault & privacy-first design · filesp.pages.dev/about",
  });
}
