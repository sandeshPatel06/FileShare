import { ImageResponse } from "next/og";
import { getArticleBySlug } from "@/lib/articles";

export const alt = "FileShare resource article";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function OpenGraphImage({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  const title = article?.seoTitle ?? "FileShare Resources";
  const category = article?.category ?? "Guides";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          backgroundColor: "#080b10",
          color: "#f1f5f9",
          border: "18px solid #10b981",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            fontWeight: 700,
            color: "#34d399",
          }}
        >
          FILESHARE · {category.toUpperCase()}
        </div>
        <div
          style={{
            display: "flex",
            maxWidth: "1000px",
            fontSize: 64,
            lineHeight: 1.15,
            fontWeight: 700,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 26,
            color: "#9aa6b8",
          }}
        >
          Real-time Markdown notes and file sharing · filesp.pages.dev
        </div>
      </div>
    ),
    size,
  );
}
