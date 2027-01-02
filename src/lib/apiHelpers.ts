import { NextRequest, NextResponse } from "next/server";
import type { ZodType } from "zod";
import { verifyPageToken } from "@/lib/jwt";
import { slugSchema } from "@/lib/validators";

/** Validates route `[slug]` parameter against `slugSchema`. */
export function validateSlugParam(slug: string): NextResponse | null {
  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid slug" },
      { status: 400 }
    );
  }
  return null;
}

/** Extracts a bearer token from the Authorization header (or optional `?token=` query param). */
export function extractRequestToken(
  req: NextRequest,
  allowQueryToken = false
): string | null {
  const authHeader = req.headers.get("authorization") ?? "";
  if (authHeader.startsWith("Bearer ")) {
    const headerToken = authHeader.slice(7).trim();
    if (headerToken) return headerToken;
  }
  if (allowQueryToken) {
    const queryToken = req.nextUrl.searchParams.get("token")?.trim();
    if (queryToken) return queryToken;
  }
  return null;
}

/**
 * Verifies request authorization against a workspace slug (and optional expected
 * `tokenVersion`) when `isProtected` is true.
 */
export async function isAuthorizedForPage(
  req: NextRequest,
  slug: string,
  isProtected: boolean,
  options?: { allowQueryToken?: boolean; expectedTokenVersion?: number }
): Promise<boolean> {
  if (!isProtected) return true;

  const token = extractRequestToken(req, Boolean(options?.allowQueryToken));
  if (!token) return false;

  const payload = await verifyPageToken(token);
  if (!payload || payload.slug !== slug) return false;

  if (options?.expectedTokenVersion !== undefined) {
    return (payload.tv ?? 1) === options.expectedTokenVersion;
  }
  return true;
}

/** Standard 401 JSON response for unauthorized workspace requests. */
export function unauthorizedResponse(): NextResponse {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

/**
 * Parses JSON request body and validates it with a Zod schema.
 * Returns discriminated union with ready-to-return 400/422 NextResponse on failure.
 */
export async function parseValidatedJson<T>(
  req: NextRequest,
  schema: ZodType<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: "Invalid JSON" }, { status: 400 }),
    };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Validation error" },
        { status: 422 }
      ),
    };
  }

  return { ok: true, data: parsed.data };
}

/** Parses SQLite / PostgreSQL timestamp strings or Date objects into whole UTC seconds. */
export function parseUtcSeconds(timestampValue: unknown): number {
  if (!timestampValue) return Math.floor(Date.now() / 1000);
  if (timestampValue instanceof Date) {
    return Math.floor(timestampValue.getTime() / 1000);
  }
  if (typeof timestampValue === "number") {
    return timestampValue > 1e11
      ? Math.floor(timestampValue / 1000)
      : Math.floor(timestampValue);
  }

  const str = String(timestampValue).trim();
  if (!str) return Math.floor(Date.now() / 1000);

  if (str.endsWith("Z") || /[+-]\d{2}(:?\d{2})?$/.test(str)) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) return Math.floor(d.getTime() / 1000);
  }

  const iso = str.includes("T") ? `${str}Z` : `${str.replace(" ", "T")}Z`;
  const parsed = new Date(iso);
  if (!isNaN(parsed.getTime())) {
    return Math.floor(parsed.getTime() / 1000);
  }

  const fallback = new Date(str);
  return isNaN(fallback.getTime())
    ? Math.floor(Date.now() / 1000)
    : Math.floor(fallback.getTime() / 1000);
}
