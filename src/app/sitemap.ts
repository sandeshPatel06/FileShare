import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/articles";
import { INTENT_LANDINGS } from "@/lib/intentLandings";
import { getAppUrl } from "@/lib/seo";

const GUIDE_UPDATED = new Date("2026-11-30T00:00:00Z");
const LEGAL_UPDATED = new Date("2026-09-29T00:00:00Z");

export default function sitemap(): MetadataRoute.Sitemap {
  const appUrl = getAppUrl();
  const articles = getAllArticles();

  const latestArticleDate = articles.reduce((latest, article) => {
    const parsed = new Date(article.date);
    return !Number.isNaN(parsed.getTime()) && parsed > latest ? parsed : latest;
  }, GUIDE_UPDATED);

  const defaultPreview = [`${appUrl}/og-image.png`];

  const routes: MetadataRoute.Sitemap = [
    {
      url: appUrl,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 1.0,
      images: defaultPreview,
    },
    {
      url: `${appUrl}/guide`,
      lastModified: GUIDE_UPDATED,
      changeFrequency: "monthly",
      priority: 0.9,
      images: [`${appUrl}/guide/opengraph-image`],
    },
    {
      url: `${appUrl}/resources`,
      lastModified: latestArticleDate,
      changeFrequency: "weekly",
      priority: 0.9,
      images: [`${appUrl}/resources/opengraph-image`],
    },
    {
      url: `${appUrl}/about`,
      lastModified: LEGAL_UPDATED,
      changeFrequency: "monthly",
      priority: 0.85,
      images: [`${appUrl}/about/opengraph-image`],
    },
    {
      url: `${appUrl}/contact`,
      lastModified: LEGAL_UPDATED,
      changeFrequency: "monthly",
      priority: 0.8,
      images: defaultPreview,
    },
    {
      url: `${appUrl}/privacy`,
      lastModified: LEGAL_UPDATED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${appUrl}/terms`,
      lastModified: LEGAL_UPDATED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${appUrl}/cookies`,
      lastModified: LEGAL_UPDATED,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  for (const page of INTENT_LANDINGS) {
    routes.push({
      url: `${appUrl}/${page.slug}`,
      lastModified: GUIDE_UPDATED,
      changeFrequency: "monthly",
      priority: 0.8,
      images: defaultPreview,
    });
  }

  for (const article of articles) {
    const published = new Date(article.date);
    routes.push({
      url: `${appUrl}/resources/${article.slug}`,
      lastModified: Number.isNaN(published.getTime()) ? GUIDE_UPDATED : published,
      changeFrequency: "monthly",
      priority: 0.85,
      images: [`${appUrl}/resources/${article.slug}/opengraph-image`],
    });
  }

  return routes;
}
