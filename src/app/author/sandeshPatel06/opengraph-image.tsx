import { AUTHOR } from "@/lib/author";
import { createBrandedOgImage, OG_CARD_SIZE } from "@/lib/ogCard";

export const alt = `${AUTHOR.name} (@${AUTHOR.githubUsername}) — FileShare Author`;
export const size = OG_CARD_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return createBrandedOgImage({
    eyebrow: `FILESHARE · AUTHOR (@${AUTHOR.githubUsername})`,
    title: AUTHOR.name,
    subtitle: `${AUTHOR.bio} · filesp.pages.dev${AUTHOR.path}`,
  });
}
