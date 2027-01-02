import { NextResponse } from "next/server";
import { getAllArticles } from "@/lib/articles";
import { getAppUrl } from "@/lib/seo";
import { escapeXml, getLatestArticleIsoDate } from "@/lib/sitemaps";

export const dynamic = "force-static";

export function GET() {
  const appUrl = getAppUrl();
  const articles = getAllArticles();
  const lastBuildDate = new Date(getLatestArticleIsoDate()).toUTCString();

  const itemsXml = articles
    .map((article) => {
      const url = `${appUrl}/resources/${article.slug}`;
      const pubDate = new Date(article.publishedAt || article.date);
      const pubDateStr = Number.isNaN(pubDate.getTime())
        ? lastBuildDate
        : pubDate.toUTCString();

      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${pubDateStr}</pubDate>
      <category>${escapeXml(article.category)}</category>
      <author>sandeshpatel.sp.93@gmail.com (${escapeXml(article.author)})</author>
      <description>${escapeXml(article.description)}</description>
    </item>`;
    })
    .join("\n");

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>FileShare Engineering Resources &amp; Guides</title>
    <link>${escapeXml(`${appUrl}/resources`)}</link>
    <description>Practical engineering guides on real-time collaborative note-taking, Markdown workflows, and 500MB file vaults.</description>
    <language>en-us</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(`${appUrl}/feed.xml`)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>\n`;

  return new NextResponse(rssXml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
