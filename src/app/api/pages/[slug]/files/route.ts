import { NextRequest, NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimiter";
import {
  isAuthorizedForPage,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import { getPageSummary, listFilesForPage } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// GET /api/pages/[slug]/files — list all files for a page (verifies auth if protected)
export async function GET(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await getPageSummary(slug);
  if (
    page &&
    !(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
      expectedTokenVersion: Number(page.tokenVersion ?? 1),
    }))
  ) {
    return unauthorizedResponse();
  }

  try {
    const formattedFiles = await listFilesForPage(slug);
    return NextResponse.json(formattedFiles);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch files";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
