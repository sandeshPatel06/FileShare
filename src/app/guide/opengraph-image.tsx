import { createBrandedOgImage, OG_CARD_SIZE } from "@/lib/ogCard";

export const alt = "FileShare Documentation & User Guide";
export const size = OG_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandedOgImage({
    eyebrow: "FILESHARE · DOCUMENTATION",
    title: "Complete User Guide: Live Notes, 500 MB Vault & QR Handoff",
    subtitle: "Step-by-step workflows with zero registration · filesp.pages.dev/guide",
  });
}
