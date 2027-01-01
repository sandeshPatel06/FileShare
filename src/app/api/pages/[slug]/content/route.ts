import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { updateContentSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimiter";
import { pageEvents } from "@/lib/events";
import {
  isAuthorizedForPage,
  parseValidatedJson,
  unauthorizedResponse,
} from "@/lib/apiHelpers";
import { ensurePublicPageExists, markSlugCreated } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// PATCH /api/pages/[slug]/content — update editor text & broadcast live event
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const page = await ensurePublicPageExists(slug);

  if (!(await isAuthorizedForPage(req, slug, Boolean(page.isProtected)))) {
    return unauthorizedResponse();
  }

  const parsed = await parseValidatedJson(req, updateContentSchema);
  if (!parsed.ok) return parsed.response;

  await db
    .prepare(`UPDATE pages SET content = ?, updatedAt = CURRENT_TIMESTAMP WHERE slug = ?`)
    .run(parsed.data.content, slug);

  markSlugCreated(slug, page.isProtected, parsed.data.content);

  pageEvents.emit(slug, {
    type: "content_updated",
    content: parsed.data.content,
    senderId: parsed.data.clientId,
  });

  return NextResponse.json({ ok: true });
}
