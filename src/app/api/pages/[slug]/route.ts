import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { rateLimit } from "@/lib/rateLimiter";
import {
  isAuthorizedForPage,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { removeStoredAsset } from "@/lib/storage";
import {
  getPageRecord,
  getPageSummary,
  invalidateFileListCache,
  invalidatePageCaches,
} from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

interface FileRow {
  storedName: string;
}

// GET /api/pages/[slug] — fetch page metadata (withholds content if protected & unauthenticated)
export async function GET(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await getPageRecord(slug);

  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const isProtected = Boolean(page.isProtected);
  const hasValidToken = isProtected
    ? await isAuthorizedForPage(req, slug, true, {
        expectedTokenVersion: Number(page.tokenVersion ?? 1),
      })
    : false;

  return NextResponse.json({
    slug: page.slug,
    content: isProtected && !hasValidToken ? "" : (page.content ?? ""),
    isProtected,
  });
}

// DELETE /api/pages/[slug] — delete workspace and associated files permanently
export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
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

  try {
    const files = (await db
      .prepare("SELECT storedName FROM files WHERE slug = ?")
      .all(slug)) as FileRow[];

    await db.transaction(async (tx) => {
      await tx.prepare("DELETE FROM files WHERE slug = ?").run(slug);
      await tx.prepare("DELETE FROM pages WHERE slug = ?").run(slug);
    });

    invalidatePageCaches(slug);
    invalidateFileListCache(slug);

    // Metadata deletion must not leave inaccessible local or B2 objects behind.
    await Promise.all(files.map(({ storedName }) => removeStoredAsset(storedName)));

    return NextResponse.json({ success: true, message: "Workspace deleted permanently" });
  } catch (err: unknown) {
    console.error("Failed to delete workspace:", err);
    return NextResponse.json({ error: "Failed to delete workspace" }, { status: 500 });
  }
}
