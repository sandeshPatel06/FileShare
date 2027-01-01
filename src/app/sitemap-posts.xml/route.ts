import { NextResponse } from "next/server";
import {
  getPostEntries,
  renderUrlSetXml,
  XML_RESPONSE_HEADERS,
} from "@/lib/sitemaps";

export const dynamic = "force-static";

export function GET() {
  const xml = renderUrlSetXml(getPostEntries(), true);
  return new NextResponse(xml, { status: 200, headers: XML_RESPONSE_HEADERS });
}
