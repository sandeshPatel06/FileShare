import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { verifyPasswordSchema } from "@/lib/validators";
import { signPageToken } from "@/lib/jwt";
import { rateLimit } from "@/lib/rateLimiter";
import { parseValidatedJson, validateSlugParam } from "@/lib/apiHelpers";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

interface PageRow {
  isProtected: number;
  passwordHash: string | null;
  tokenVersion?: number;
}

// POST /api/pages/[slug]/verify — compare password, return JWT
export async function POST(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "verify");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const parsed = await parseValidatedJson(req, verifyPasswordSchema);
  if (!parsed.ok) return parsed.response;

  const floorPromise = new Promise((r) => setTimeout(r, 200));
  const page = (await db
    .prepare("SELECT isProtected, passwordHash, tokenVersion FROM pages WHERE slug = ?")
    .get(slug)) as PageRow | undefined;

  if (!page || !page.isProtected || !page.passwordHash) {
    await floorPromise;
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  // Constant-time response shape: apply a uniform 200ms floor for all verification outcomes.
  const [match] = await Promise.all([
    bcrypt.compare(parsed.data.password, page.passwordHash),
    floorPromise,
  ]);
  if (!match) {
    return NextResponse.json({ error: "Invalid password" }, { status: 401 });
  }

  const token = await signPageToken(slug, Number(page.tokenVersion ?? 1));
  return NextResponse.json({ token }, { status: 200 });
}
