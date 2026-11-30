import type { MetadataRoute } from "next";
import { getAllArticles } from "@/lib/articles";
import { INTENT_LANDINGS } from "@/lib/intentLandings";
import { getAppUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const appUrl = getAppUrl();
  const articles = getAllArticles();

  // Primary static images for Google Image Sitemap indexing
  const defaultImages = [`${appUrl}/og-image.png`, `${appUrl}/logo.png`];
  const brandImages = [`${appUrl}/logo.png`, `${appUrl}/icon.png`];

  const routes: MetadataRoute.Sitemap = [
    {
      url: appUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
      images: defaultImages,
    },
    {
      url: `${appUrl}/guide`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      images: defaultImages,
    },
    {
      url: `${appUrl}/resources`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
      images: defaultImages,
    },
    {
      url: `${appUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.85,
      images: brandImages,
    },
    {
      url: `${appUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
      images: brandImages,
    },
    {
      url: `${appUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${appUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${appUrl}/cookies`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];

  for (const page of INTENT_LANDINGS) {
    routes.push({
      url: `${appUrl}/${page.slug}`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.8,
      images: defaultImages,
    });
  }

  // Use each article's publication date and route-specific share image.
  for (const article of articles) {
    const published = new Date(article.date);
    routes.push({
      url: `${appUrl}/resources/${article.slug}`,
      lastModified: Number.isNaN(published.getTime()) ? new Date() : published,
      changeFrequency: "weekly",
      priority: 0.85,
      images: [`${appUrl}/resources/${article.slug}/opengraph-image`],
    });
  }

  return routes;
}
