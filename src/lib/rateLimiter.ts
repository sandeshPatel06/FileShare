import { RateLimiterMemory } from "rate-limiter-flexible";
import { NextRequest, NextResponse } from "next/server";

type LimiterType = "verify" | "general" | "sensitive" | "upload";

const globalForRateLimit = globalThis as unknown as {
  __fileshareLimiters?: Record<LimiterType, RateLimiterMemory>;
};

const limiters =
  globalForRateLimit.__fileshareLimiters ??
  (globalForRateLimit.__fileshareLimiters = {
    verify: new RateLimiterMemory({ points: 5, duration: 60 }),
    general: new RateLimiterMemory({ points: 300, duration: 60 }),
    sensitive: new RateLimiterMemory({ points: 30, duration: 60 }),
    upload: new RateLimiterMemory({ points: 12, duration: 600 }),
  });

function getIp(req: NextRequest): string {
  // Prefer Cloudflare edge header when present, otherwise take the rightmost
  // X-Forwarded-For entry appended by the trusted origin proxy.
  const cfIp = req.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;
  const forwarded = req.headers.get("x-forwarded-for");
  const fromXff = forwarded?.split(",").map((s) => s.trim()).filter(Boolean).pop();
  return fromXff || req.headers.get("x-real-ip")?.trim() || "unknown";
}

export async function rateLimit(
  req: NextRequest,
  type: LimiterType = "general"
): Promise<NextResponse | null> {
  const ip = getIp(req);
  const limiter = limiters[type];

  try {
    await limiter.consume(ip);
    return null;
  } catch {
    return NextResponse.json(
      { error: "Too many requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": type === "upload" ? "600" : "60" } }
    );
  }
}
