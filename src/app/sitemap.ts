import type { MetadataRoute } from "next";
import { getPostEntries, getStaticPageEntries } from "@/lib/sitemaps";

export default function sitemap(): MetadataRoute.Sitemap {
  const combined = [...getStaticPageEntries(), ...getPostEntries()];

  return combined.map((entry) => ({
    url: entry.loc,
    lastModified: new Date(entry.lastmod),
    changeFrequency: entry.changefreq,
    priority: entry.priority ? Number.parseFloat(entry.priority) : undefined,
    ...(entry.images?.length
      ? { images: entry.images.map((img) => img.loc) }
      : {}),
  }));
}
