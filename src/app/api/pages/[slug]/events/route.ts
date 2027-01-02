import { NextRequest } from "next/server";
import { pageEvents } from "@/lib/events";
import { rateLimit } from "@/lib/rateLimiter";
import { isAuthorizedForPage, validateSlugParam } from "@/lib/apiHelpers";
import { getPageSummary } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/pages/[slug]/events — Server-Sent Events stream for instant real-time updates
export async function GET(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) {
    return new Response(JSON.stringify({ error: "Too many requests. Please wait a moment." }), {
      status: 429,
      headers: { "Content-Type": "application/json", "Retry-After": "60" },
    });
  }

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await getPageSummary(slug);

  if (!page) {
    return new Response(JSON.stringify({ error: "Page not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (
    !(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
      allowQueryToken: true,
      expectedTokenVersion: Number(page.tokenVersion ?? 1),
    }))
  ) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let finalizeStream = () => {};

  const stream = new ReadableStream({
    start(controller) {
      let finalized = false;

      controller.enqueue(
        encoder.encode(`event: connected\ndata: ${JSON.stringify({ slug, timestamp: Date.now() })}\n\n`)
      );

      const onPageEvent = (eventData: unknown) => {
        if (finalized) return;
        try {
          controller.enqueue(
            encoder.encode(`event: message\ndata: ${JSON.stringify(eventData)}\n\n`)
          );
        } catch {
          finalizeStream();
        }
      };

      pageEvents.on(slug, onPageEvent);

      const activeCount = pageEvents.listenerCount(slug);
      pageEvents.emit(slug, {
        type: "presence_updated",
        slug,
        activeCount,
      });

      const pingInterval = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          finalizeStream();
        }
      }, 10000);

      const onAbort = () => finalizeStream();

      finalizeStream = () => {
        if (finalized) return;
        finalized = true;
        pageEvents.off(slug, onPageEvent);
        clearInterval(pingInterval);
        req.signal.removeEventListener("abort", onAbort);
        try {
          controller.close();
        } catch {}

        const remaining = pageEvents.listenerCount(slug);
        pageEvents.emit(slug, {
          type: "presence_updated",
          slug,
          activeCount: remaining,
        });
      };

      req.signal.addEventListener("abort", onAbort, { once: true });
    },
    cancel() {
      finalizeStream();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "Content-Encoding": "none",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "SAMEORIGIN",
      "Referrer-Policy": "no-referrer",
    },
  });
}
