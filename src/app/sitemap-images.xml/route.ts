import { NextResponse } from "next/server";
import {
  getPostEntries,
  getStaticPageEntries,
  renderUrlSetXml,
  XML_RESPONSE_HEADERS,
} from "@/lib/sitemaps";

export const dynamic = "force-static";

export function GET() {
  const allWithImages = [...getStaticPageEntries(), ...getPostEntries()].filter(
    (entry) => Boolean(entry.images && entry.images.length > 0)
  );
  const xml = renderUrlSetXml(allWithImages, true);
  return new NextResponse(xml, { status: 200, headers: XML_RESPONSE_HEADERS });
}
