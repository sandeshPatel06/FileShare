/**
 * Shared XML Sitemap & RSS escaping / data helpers.
 * Excludes all user-created workspaces (/s/*), hubs (/projects), redirects (/blog),
 * and noindex utility pages (/refund).
 */

import { getAllArticles } from "@/lib/articles";
import { AUTHOR } from "@/lib/author";
import { INTENT_LANDINGS } from "@/lib/intentLandings";
import { getAppUrl } from "@/lib/seo";

export const STATIC_GUIDE_UPDATED_ISO = "2026-11-30T00:00:00.000Z";
export const STATIC_LEGAL_UPDATED_ISO = "2026-09-29T00:00:00.000Z";

export interface SitemapImageEntry {
  loc: string;
  title?: string;
  caption?: string;
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq?: "daily" | "weekly" | "monthly" | "yearly";
  priority?: string;
  images?: SitemapImageEntry[];
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function getLatestArticleIsoDate(): string {
  const articles = getAllArticles();
  let latestMs = new Date(STATIC_GUIDE_UPDATED_ISO).getTime();
  for (const article of articles) {
    const parsed = new Date(article.updatedAt || article.date).getTime();
    if (!Number.isNaN(parsed) && parsed > latestMs) {
      latestMs = parsed;
    }
  }
  return new Date(latestMs).toISOString();
}

export function getStaticPageEntries(): SitemapUrlEntry[] {
  const appUrl = getAppUrl();
  const latestArticleIso = getLatestArticleIsoDate();

  const entries: SitemapUrlEntry[] = [
    {
      loc: appUrl,
      lastmod: latestArticleIso,
      changefreq: "weekly",
      priority: "1.0",
      images: [
        {
          loc: `${appUrl}/og-image.png`,
          title: "FileShare — Live Notes & 500MB File Sharing",
          caption: "Real-time collaborative Markdown notepad and file vault preview",
        },
        {
          loc: `${appUrl}/hero-collaboration.webp`,
          title: "FileShare Collaborative Workspace Illustration",
        },
      ],
    },
    {
      loc: `${appUrl}/guide`,
      lastmod: STATIC_GUIDE_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.9",
      images: [
        {
          loc: `${appUrl}/guide/opengraph-image`,
          title: "FileShare Complete User Guide",
        },
      ],
    },
    {
      loc: `${appUrl}/resources`,
      lastmod: latestArticleIso,
      changefreq: "weekly",
      priority: "0.9",
      images: [
        {
          loc: `${appUrl}/resources/opengraph-image`,
          title: "FileShare Engineering Resources & Practical Guides",
        },
      ],
    },
    {
      loc: `${appUrl}/about`,
      lastmod: STATIC_LEGAL_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.85",
      images: [
        {
          loc: `${appUrl}/about/opengraph-image`,
          title: "About FileShare Architecture & Privacy",
        },
      ],
    },
    {
      loc: `${appUrl}${AUTHOR.path}`,
      lastmod: latestArticleIso,
      changefreq: "monthly",
      priority: "0.8",
      images: [
        {
          loc: `${appUrl}${AUTHOR.path}/opengraph-image`,
          title: `${AUTHOR.name} (@${AUTHOR.githubUsername}) — FileShare Author`,
        },
      ],
    },
    {
      loc: `${appUrl}/contact`,
      lastmod: STATIC_LEGAL_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.8",
    },
    {
      loc: `${appUrl}/privacy`,
      lastmod: STATIC_LEGAL_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      loc: `${appUrl}/terms`,
      lastmod: STATIC_LEGAL_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.7",
    },
    {
      loc: `${appUrl}/cookies`,
      lastmod: STATIC_LEGAL_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.7",
    },
  ];

  for (const intent of INTENT_LANDINGS) {
    entries.push({
      loc: `${appUrl}/${intent.slug}`,
      lastmod: STATIC_GUIDE_UPDATED_ISO,
      changefreq: "monthly",
      priority: "0.8",
      images: [
        {
          loc: `${appUrl}/og-image.png`,
          title: `FileShare — ${intent.title}`,
        },
      ],
    });
  }

  return entries;
}

export function getPostEntries(): SitemapUrlEntry[] {
  const appUrl = getAppUrl();
  return getAllArticles().map((article) => {
    const parsed = new Date(article.updatedAt || article.date);
    const lastmod = Number.isNaN(parsed.getTime())
      ? STATIC_GUIDE_UPDATED_ISO
      : parsed.toISOString();

    return {
      loc: `${appUrl}/resources/${article.slug}`,
      lastmod,
      changefreq: "monthly",
      priority: "0.85",
      images: [
        {
          loc: `${appUrl}/resources/${article.slug}/opengraph-image`,
          title: article.seoTitle,
          caption: article.description,
        },
      ],
    };
  });
}

export function renderUrlSetXml(entries: SitemapUrlEntry[], includeImages = false): string {
  const imageNs = includeImages
    ? ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"'
    : "";
  const items = entries
    .map((entry) => {
      const imageTags =
        includeImages && entry.images?.length
          ? entry.images
              .map(
                (img) =>
                  `\n    <image:image>\n      <image:loc>${escapeXml(img.loc)}</image:loc>${
                    img.title ? `\n      <image:title>${escapeXml(img.title)}</image:title>` : ""
                  }${
                    img.caption
                      ? `\n      <image:caption>${escapeXml(img.caption)}</image:caption>`
                      : ""
                  }\n    </image:image>`
              )
              .join("")
          : "";

      return `  <url>
    <loc>${escapeXml(entry.loc)}</loc>
    <lastmod>${escapeXml(entry.lastmod)}</lastmod>${
        entry.changefreq ? `\n    <changefreq>${entry.changefreq}</changefreq>` : ""
      }${entry.priority ? `\n    <priority>${entry.priority}</priority>` : ""}${imageTags}
  </url>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${imageNs}>
${items}
</urlset>\n`;
}

export function renderSitemapIndexXml(
  sitemaps: Array<{ loc: string; lastmod: string }>
): string {
  const items = sitemaps
    .map(
      (sm) => `  <sitemap>
    <loc>${escapeXml(sm.loc)}</loc>
    <lastmod>${escapeXml(sm.lastmod)}</lastmod>
  </sitemap>`
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>\n`;
}

export const XML_RESPONSE_HEADERS: Record<string, string> = {
  "Content-Type": "application/xml; charset=utf-8",
  "X-Robots-Tag": "noindex",
  "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
};
