import { NextResponse } from "next/server";
import {
  getStaticPageEntries,
  renderUrlSetXml,
  XML_RESPONSE_HEADERS,
} from "@/lib/sitemaps";

export const dynamic = "force-static";

export function GET() {
  const xml = renderUrlSetXml(getStaticPageEntries(), true);
  return new NextResponse(xml, { status: 200, headers: XML_RESPONSE_HEADERS });
}
