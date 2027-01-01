import { NextRequest } from "next/server";
import { pageEvents } from "@/lib/events";
import { rateLimit } from "@/lib/rateLimiter";
import { isAuthorizedForPage } from "@/lib/apiHelpers";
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
  const page = await getPageSummary(slug);

  if (!page) {
    return new Response(JSON.stringify({ error: "Page not found" }), {
      status: 404,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), { allowQueryToken: true }))) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const encoder = new TextEncoder();
  let cleanupStream = () => {};

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(`event: connected\ndata: ${JSON.stringify({ slug, timestamp: Date.now() })}\n\n`)
      );

      const onPageEvent = (eventData: unknown) => {
        try {
          controller.enqueue(
            encoder.encode(`event: message\ndata: ${JSON.stringify(eventData)}\n\n`)
          );
        } catch {
          // Stream closed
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
          clearInterval(pingInterval);
        }
      }, 10000);

      cleanupStream = () => {
        pageEvents.off(slug, onPageEvent);
        clearInterval(pingInterval);
      };

      req.signal.addEventListener("abort", () => {
        cleanupStream();
        try {
          controller.close();
        } catch {}

        const remaining = pageEvents.listenerCount(slug);
        pageEvents.emit(slug, {
          type: "presence_updated",
          slug,
          activeCount: remaining,
        });
      });
    },
    cancel() {
      cleanupStream();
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
