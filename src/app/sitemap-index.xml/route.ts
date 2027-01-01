import { NextResponse } from "next/server";
import { getAppUrl } from "@/lib/seo";
import {
  getLatestArticleIsoDate,
  renderSitemapIndexXml,
  STATIC_GUIDE_UPDATED_ISO,
  XML_RESPONSE_HEADERS,
} from "@/lib/sitemaps";

export const dynamic = "force-static";

export function GET() {
  const appUrl = getAppUrl();
  const latestArticleIso = getLatestArticleIsoDate();

  const xml = renderSitemapIndexXml([
    { loc: `${appUrl}/sitemap-pages.xml`, lastmod: STATIC_GUIDE_UPDATED_ISO },
    { loc: `${appUrl}/sitemap-posts.xml`, lastmod: latestArticleIso },
    { loc: `${appUrl}/sitemap-images.xml`, lastmod: latestArticleIso },
  ]);

  return new NextResponse(xml, { status: 200, headers: XML_RESPONSE_HEADERS });
}
