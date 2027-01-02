import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { renameSlugSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimiter";
import {
  isAuthorizedForPage,
  parseValidatedJson,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { getPageSummary, recordSlugRenameCaches } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// PATCH /api/pages/[slug]/rename — atomically rename workspace slug & insert redirect
export async function PATCH(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const parsed = await parseValidatedJson(req, renameSlugSchema);
  if (!parsed.ok) return parsed.response;

  const { newSlug } = parsed.data;

  const oldPage = await getPageSummary(slug);
  if (!oldPage) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  if (
    !(await isAuthorizedForPage(req, slug, Boolean(oldPage.isProtected), {
      expectedTokenVersion: Number(oldPage.tokenVersion ?? 1),
    }))
  ) {
    return unauthorizedResponse();
  }

  if (newSlug === slug) {
    return NextResponse.json({ newSlug });
  }

  try {
    let redirected = false;
    await db.transaction(async (tx) => {
      const existingTarget = await tx.prepare("SELECT slug FROM pages WHERE slug = ?").get(newSlug);
      if (existingTarget) {
        redirected = true;
        return;
      }

      await tx
        .prepare(`UPDATE pages SET slug = ?, updatedAt = CURRENT_TIMESTAMP WHERE slug = ?`)
        .run(newSlug, slug);
      await tx.prepare(`UPDATE files SET slug = ? WHERE slug = ?`).run(newSlug, slug);
      await tx
        .prepare(`INSERT OR REPLACE INTO redirects (oldSlug, newSlug) VALUES (?, ?)`)
        .run(slug, newSlug);
    });

    if (redirected) {
      return NextResponse.json({ newSlug, redirected: true });
    }

    recordSlugRenameCaches(slug, newSlug);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (/unique|constraint/i.test(msg)) {
      return NextResponse.json({ newSlug, redirected: true });
    }
    return NextResponse.json({ error: "Failed to rename workspace" }, { status: 500 });
  }

  return NextResponse.json({ newSlug });
}
