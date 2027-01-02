import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { updateContentSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimiter";
import { pageEvents } from "@/lib/events";
import {
  isAuthorizedForPage,
  parseValidatedJson,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { ensurePublicPageExists, updateCachedPageContent } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// PATCH /api/pages/[slug]/content — update editor text & broadcast live event
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await ensurePublicPageExists(slug);

  const authorized = await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
    expectedTokenVersion: Number(page.tokenVersion ?? 1),
  });
  if (!authorized) {
    return unauthorizedResponse();
  }

  const parsed = await parseValidatedJson(req, updateContentSchema);
  if (!parsed.ok) return parsed.response;

  // Enforce protection state in SQL too so concurrent locking rejects unauthorized writes.
  const writeResult = await db
    .prepare(
      `UPDATE pages SET content = ?, updatedAt = CURRENT_TIMESTAMP WHERE slug = ? AND (isProtected = 0 OR ? = 1)`
    )
    .run(parsed.data.content, slug, page.isProtected ? 1 : 0);

  if (writeResult.changes === 0) {
    return unauthorizedResponse();
  }

  updateCachedPageContent(slug, parsed.data.content);

  pageEvents.emit(slug, {
    type: "content_updated",
    content: parsed.data.content,
    senderId: parsed.data.clientId,
  });

  return NextResponse.json({ ok: true });
}
