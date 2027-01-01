import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import db from "@/lib/db";
import { createPageSchema, slugSchema } from "@/lib/validators";
import { rateLimit } from "@/lib/rateLimiter";
import { parseValidatedJson } from "@/lib/apiHelpers";
import {
  checkSlugAvailability,
  generateAvailableSlug,
  markSlugCreated,
} from "@/lib/workspaceService";

// POST /api/pages/create
export async function POST(req: NextRequest) {
  // "sensitive" budget: this route may bcrypt-hash (cost 12) — the loose
  // general limiter would allow CPU exhaustion at 300 req/60s.
  const limited = await rateLimit(req, "sensitive");
  if (limited) return limited;

  const parsed = await parseValidatedJson(req, createPageSchema);
  if (!parsed.ok) return parsed.response;

  const { slug, password } = parsed.data;

  try {
    // Database primary key constraint remains the final source of truth.
    const existing = await db.prepare("SELECT slug FROM pages WHERE slug = ?").get(slug);
    if (existing) {
      markSlugCreated(slug, 0);
      return NextResponse.json({ slug, exists: true }, { status: 200 });
    }

    const passwordHash = password ? await bcrypt.hash(password, 12) : null;
    const isProtected = password ? 1 : 0;

    const result = await db
      .prepare(`INSERT OR IGNORE INTO pages (slug, content, isProtected, passwordHash) VALUES (?, ?, ?, ?)`)
      .run(slug, "", isProtected, passwordHash);

    if (result.changes === 0) {
      return NextResponse.json({ slug, exists: true }, { status: 200 });
    }

    markSlugCreated(slug, isProtected, "");
    return NextResponse.json({ slug }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create space" }, { status: 500 });
  }
}

// GET /api/pages/create?slug=xyz — check availability (deduped + cached)
// GET /api/pages/create?new=true[&prefix=notes] — generate unused slug in 1 batch query
export async function GET(req: NextRequest) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const isNew =
    req.nextUrl.searchParams.get("new") === "true" ||
    req.nextUrl.searchParams.get("random") === "true";

  if (isNew) {
    const rawPrefix = req.nextUrl.searchParams.get("prefix") ?? "";
    const candidate = await generateAvailableSlug(rawPrefix);
    return NextResponse.json({ slug: candidate, available: true });
  }

  const slug = req.nextUrl.searchParams.get("slug") ?? "";
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return NextResponse.json({
      available: false,
      error: parsed.error.issues[0]?.message ?? "Validation error",
    });
  }

  try {
    const available = await checkSlugAvailability(slug);
    return NextResponse.json({ available });
  } catch {
    return NextResponse.json({ available: true });
  }
}
