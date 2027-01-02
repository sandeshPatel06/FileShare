import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { rateLimit } from "@/lib/rateLimiter";
import { pageEvents } from "@/lib/events";
import {
  isAuthorizedForPage,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { removeStoredAsset } from "@/lib/storage";
import { getPageSummary, invalidateFileListCache } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string; id: string }>;
}

interface FileRow {
  storedName: string;
}

// DELETE /api/pages/[slug]/files/[id]
export async function DELETE(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug, id } = await ctx.params;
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

  const fileRecord = (await db
    .prepare("SELECT storedName FROM files WHERE fileId = ? AND slug = ?")
    .get(id, slug)) as FileRow | undefined;
  if (!fileRecord) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  await db.prepare("DELETE FROM files WHERE fileId = ? AND slug = ?").run(id, slug);
  await db.prepare("UPDATE pages SET updatedAt = CURRENT_TIMESTAMP WHERE slug = ?").run(slug);
  invalidateFileListCache(slug);

  try {
    await removeStoredAsset(fileRecord.storedName);
  } catch (err) {
    console.error("Failed to delete file asset:", err);
  }

  pageEvents.emit(slug, {
    type: "files_updated",
    action: "deleted",
    fileId: id,
  });

  return NextResponse.json({ ok: true });
}
