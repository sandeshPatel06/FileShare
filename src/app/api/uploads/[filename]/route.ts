import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import fs from "fs";
import { Readable } from "stream";
import { rateLimit } from "@/lib/rateLimiter";
import { getFromB2, hasB2Storage } from "@/lib/b2";
import { isAuthorizedForPage, unauthorizedResponse } from "@/lib/apiHelpers";
import { resolveUploadPath, statLocalUpload } from "@/lib/storage";
import { getPageSummary } from "@/lib/workspaceService";

interface RouteContext {
  params: Promise<{ filename: string }>;
}

interface FileRow {
  slug: string;
  mimetype: string;
  originalName: string;
  size: number;
}

// GET /api/uploads/[filename] — stream stored file with Range support & same-origin framing
export async function GET(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  try {
    const { filename } = await ctx.params;
    const resolved = resolveUploadPath(filename);
    if (!resolved) {
      return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
    }

    const { safeName: safeFilename, filePath } = resolved;

    const fileRecord = (await db
      .prepare("SELECT slug, mimetype, originalName, size FROM files WHERE storedName = ?")
      .get(safeFilename)) as FileRow | undefined;

    if (!fileRecord) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    let contentType = fileRecord.mimetype || "application/octet-stream";
    if (safeFilename.toLowerCase().endsWith(".pdf")) {
      contentType = "application/pdf";
    }

    const page = await getPageSummary(fileRecord.slug);
    if (!page) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const isProtected = Boolean(page.isProtected);
    if (
      isProtected &&
      !(await isAuthorizedForPage(req, fileRecord.slug, true, {
        allowQueryToken: true,
        expectedTokenVersion: Number(page.tokenVersion ?? 1),
      }))
    ) {
      return unauthorizedResponse();
    }

    // Keep public caching brief so files remain protected promptly if the workspace is later locked.
    const cacheControl = isProtected
      ? "private, no-store"
      : "public, max-age=60, must-revalidate";

    const asciiFallback =
      (fileRecord.originalName || safeFilename)
        .replace(/[^\x20-\x7E]/g, "_")
        .replace(/["\\]/g, "_")
        .slice(0, 120) || "download";
    const dangerousInlineType =
      /^(text\/html|application\/x?html|image\/svg\+xml|application\/javascript|text\/javascript|application\/xml)/i.test(
        contentType
      );
    const contentDisposition = `${dangerousInlineType ? "attachment" : "inline"}; filename="${asciiFallback}"; filename*=UTF-8''${encodeURIComponent(fileRecord.originalName || safeFilename)}`;
    const fileCsp = dangerousInlineType ? "sandbox" : "frame-ancestors 'self'";

    const commonHeaders = {
      "Accept-Ranges": "bytes",
      "Content-Type": contentType,
      "Content-Disposition": contentDisposition,
      "X-Frame-Options": "SAMEORIGIN",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": fileCsp,
      "Cross-Origin-Resource-Policy": "same-origin",
      "Cache-Control": cacheControl,
    };

    const rangeHeader = req.headers.get("range");
    const localStat = await statLocalUpload(filePath);

    if (!localStat && hasB2Storage()) {
      const b2Data = await getFromB2(safeFilename, rangeHeader);
      if (b2Data) {
        const b2Headers: Record<string, string> = { ...commonHeaders };
        if (b2Data.contentLength) b2Headers["Content-Length"] = b2Data.contentLength.toString();
        if (b2Data.contentRange) b2Headers["Content-Range"] = b2Data.contentRange;

        const webStream =
          b2Data.stream instanceof Readable
            ? (Readable.toWeb(b2Data.stream) as ReadableStream<Uint8Array>)
            : (b2Data.stream as unknown as ReadableStream<Uint8Array>);

        return new NextResponse(webStream, {
          status: b2Data.statusCode,
          headers: b2Headers,
        });
      }
    }

    if (!localStat) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const fileSize = localStat.size;

    if (rangeHeader) {
      const match = /^bytes=(\d+)-(\d*)$/.exec(rangeHeader.trim());
      if (!match) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${fileSize}` },
        });
      }
      const start = parseInt(match[1], 10);
      let end = match[2] === "" ? fileSize - 1 : parseInt(match[2], 10);
      if (end >= fileSize) end = fileSize - 1;

      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= fileSize || start > end) {
        return new NextResponse(null, {
          status: 416,
          headers: { "Content-Range": `bytes */${fileSize}` },
        });
      }

      const chunkSize = end - start + 1;
      const nodeStream = fs.createReadStream(filePath, { start, end });
      const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

      return new NextResponse(webStream, {
        status: 206,
        headers: {
          ...commonHeaders,
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Content-Length": chunkSize.toString(),
        },
      });
    }

    const nodeStream = fs.createReadStream(filePath);
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 200,
      headers: {
        ...commonHeaders,
        "Content-Length": fileSize.toString(),
      },
    });
  } catch {
    return NextResponse.json({ error: "Failed to serve file" }, { status: 500 });
  }
}
