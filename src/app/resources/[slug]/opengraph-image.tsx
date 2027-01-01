import { getArticleBySlug } from "@/lib/articles";
import { createBrandedOgImage, OG_CARD_SIZE } from "@/lib/ogCard";

export const alt = "FileShare resource article";
export const size = OG_CARD_SIZE;
export const contentType = "image/png";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function OpenGraphImage({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  const title = article?.seoTitle ?? "FileShare Resources";
  const category = article?.category ?? "Guides";

  return createBrandedOgImage({
    eyebrow: `FILESHARE · ${category.toUpperCase()}`,
    title,
    subtitle: "Real-time Markdown notes and file sharing · filesp.pages.dev",
  });
}
