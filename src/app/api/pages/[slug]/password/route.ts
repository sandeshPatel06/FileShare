import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { setPasswordSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimiter";
import {
  isAuthorizedForPage,
  parseValidatedJson,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { getPageSummary, invalidatePageCaches } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// PATCH /api/pages/[slug]/password — set or remove password (rotates tokenVersion to revoke old sessions)
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "sensitive");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await getPageSummary(slug);
  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  if (
    !(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
      expectedTokenVersion: Number(page.tokenVersion ?? 1),
    }))
  ) {
    return unauthorizedResponse();
  }

  const parsed = await parseValidatedJson(req, setPasswordSchema);
  if (!parsed.ok) return parsed.response;

  const { password } = parsed.data;

  if (password === null) {
    await db
      .prepare(
        `UPDATE pages SET isProtected = 0, passwordHash = NULL, tokenVersion = COALESCE(tokenVersion, 1) + 1, updatedAt = CURRENT_TIMESTAMP WHERE slug = ?`
      )
      .run(slug);
    invalidatePageCaches(slug);
    return NextResponse.json({ isProtected: false });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await db
    .prepare(
      `UPDATE pages SET isProtected = 1, passwordHash = ?, tokenVersion = COALESCE(tokenVersion, 1) + 1, updatedAt = CURRENT_TIMESTAMP WHERE slug = ?`
    )
    .run(passwordHash, slug);

  invalidatePageCaches(slug);
  return NextResponse.json({ isProtected: true });
}
