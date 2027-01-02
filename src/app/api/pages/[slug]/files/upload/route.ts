import { NextRequest, NextResponse } from "next/server";
import db from "@/lib/db";
import { rateLimit } from "@/lib/rateLimiter";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/lib/validators";
import { pageEvents } from "@/lib/events";
import { hasB2Storage, uploadToB2 } from "@/lib/b2";
import {
  isAuthorizedForPage,
  unauthorizedResponse,
  validateSlugParam,
} from "@/lib/apiHelpers";
import {
  ensureUploadsDir,
  removeStoredAsset,
  resolveUploadPath,
  statLocalUpload,
  unlinkLocalFile,
} from "@/lib/storage";
import {
  ensurePublicPageExists,
  invalidateFileListCache,
} from "@/lib/workspaceService";
import { randomUUID } from "crypto";
import fs from "fs";
import { Readable } from "stream";
import busboy from "busboy";

export const dynamic = "force-dynamic";
export const maxDuration = 300; // 5-minute upload duration limit for large files

interface RouteContext {
  params: Promise<{ slug: string }>;
}

// POST /api/pages/[slug]/files/upload — stream file upload up to 500 MB
export async function POST(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "upload");
  if (limited) return limited;

  const requestLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(requestLength) && requestLength > MAX_FILE_SIZE + 1024 * 1024) {
    return NextResponse.json({ error: "Upload exceeds the 500 MB limit" }, { status: 413 });
  }

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await ensurePublicPageExists(slug);

  if (
    !(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
      expectedTokenVersion: Number(page.tokenVersion ?? 1),
    }))
  ) {
    return unauthorizedResponse();
  }

  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Content-Type must be multipart/form-data" }, { status: 400 });
  }

  let filePath = "";
  let uploadedStoredName = "";

  try {
    await ensureUploadsDir();

    const bb = busboy({
      headers: { "content-type": contentType },
      limits: { fileSize: MAX_FILE_SIZE, files: 1 },
    });

    const fileId = randomUUID();
    let originalName = "file";
    let storedName = "";
    let mimetype = "application/octet-stream";
    let fileSize = 0;
    let limitExceeded = false;
    let fileFound = false;

    let pendingWriteStream: fs.WriteStream | null = null;

    const parsePromise = new Promise<{
      fileId: string;
      originalName: string;
      storedName: string;
      mimetype: string;
      size: number;
    }>((resolve, reject) => {
      let settled = false;
      const fail = (err: unknown) => {
        if (settled) return;
        settled = true;
        try {
          bb.destroy();
        } catch {}
        if (pendingWriteStream) {
          try {
            pendingWriteStream.destroy();
          } catch {}
        }
        reject(err instanceof Error ? err : new Error("File upload failed"));
      };
      const done = (value: {
        fileId: string;
        originalName: string;
        storedName: string;
        mimetype: string;
        size: number;
      }) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };

      bb.on("file", (_name, fileStream, info) => {
        fileFound = true;
        originalName = (info.filename || "file").slice(0, 255);
        mimetype = info.mimeType || "application/octet-stream";
        if (!ALLOWED_MIME_TYPES.has(mimetype)) {
          fileStream.resume();
          fail(new Error("File type not allowed"));
          return;
        }
        const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, "_");
        storedName = `${fileId}-${safeName}`;
        const resolved = resolveUploadPath(storedName);
        if (!resolved) {
          fileStream.resume();
          fail(new Error("Invalid upload filename"));
          return;
        }
        filePath = resolved.filePath;

        const writeStream = fs.createWriteStream(filePath);
        pendingWriteStream = writeStream;

        fileStream.on("data", (chunk: Buffer) => {
          fileSize += chunk.length;
        });

        fileStream.on("limit", () => {
          limitExceeded = true;
          fileStream.unpipe(writeStream);
          writeStream.destroy();
          fileStream.resume();
        });

        fileStream.on("error", (err) => fail(err));
        fileStream.pipe(writeStream);
        writeStream.on("error", (err) => fail(err));
      });

      bb.on("finish", () => {
        if (!fileFound) {
          fail(new Error("No file provided"));
          return;
        }

        const finalize = async () => {
          if (limitExceeded || fileSize > MAX_FILE_SIZE) {
            await unlinkLocalFile(filePath);
            fail(new Error("File size exceeds the 500 MB limit"));
            return;
          }
          done({
            fileId,
            originalName,
            storedName,
            mimetype,
            size: fileSize,
          });
        };

        if (pendingWriteStream && !pendingWriteStream.closed && !pendingWriteStream.writableFinished) {
          pendingWriteStream.on("finish", () => {
            void finalize();
          });
        } else {
          void finalize();
        }
      });

      bb.on("error", (err) => fail(err));
    });

    if (req.body) {
      const nodeStream = Readable.fromWeb(req.body as import("stream/web").ReadableStream);
      const onAbort = () => {
        try {
          nodeStream.destroy(new Error("Upload aborted"));
        } catch {}
        try {
          bb.destroy(new Error("Upload aborted"));
        } catch {}
      };
      req.signal.addEventListener("abort", onAbort, { once: true });
      nodeStream.on("error", (err) => {
        try {
          bb.destroy(err instanceof Error ? err : new Error("Upload stream error"));
        } catch {}
      });
      nodeStream.pipe(bb);
    } else {
      return NextResponse.json({ error: "Empty request body" }, { status: 400 });
    }

    const uploadedInfo = await parsePromise;
    uploadedStoredName = uploadedInfo.storedName;
    const downloadURL = `/api/uploads/${uploadedInfo.storedName}`;

    if (!ALLOWED_MIME_TYPES.has(uploadedInfo.mimetype)) {
      await unlinkLocalFile(filePath);
      return NextResponse.json({ error: "File type not allowed" }, { status: 422 });
    }

    const b2Active = hasB2Storage();
    if (b2Active && filePath && (await statLocalUpload(filePath))) {
      const isLarge = uploadedInfo.size > 10 * 1024 * 1024;
      const b2Payload = isLarge
        ? fs.createReadStream(filePath)
        : await fs.promises.readFile(filePath);
      const b2Uploaded = await uploadToB2(
        uploadedInfo.storedName,
        b2Payload,
        uploadedInfo.mimetype,
        uploadedInfo.size
      );
      if (!b2Uploaded) {
        console.warn(
          `[Storage] Warning: Backblaze B2 upload failed for ${uploadedInfo.storedName}; file remains on local disk.`
        );
      } else {
        // Free temporary container disk space once durable B2 object is stored.
        await unlinkLocalFile(filePath);
      }
    }

    await db
      .prepare(`
        INSERT INTO files (fileId, slug, originalName, storedName, mimetype, size, downloadURL)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        uploadedInfo.fileId,
        slug,
        uploadedInfo.originalName,
        uploadedInfo.storedName,
        uploadedInfo.mimetype,
        uploadedInfo.size,
        downloadURL
      );

    await db
      .prepare(`UPDATE pages SET updatedAt = CURRENT_TIMESTAMP WHERE slug = ?`)
      .run(slug);

    invalidateFileListCache(slug);

    pageEvents.emit(slug, {
      type: "files_updated",
      action: "uploaded",
      fileId: uploadedInfo.fileId,
    });

    return NextResponse.json(
      {
        fileId: uploadedInfo.fileId,
        originalName: uploadedInfo.originalName,
        downloadURL,
        mimetype: uploadedInfo.mimetype,
        size: uploadedInfo.size,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (uploadedStoredName) {
      await removeStoredAsset(uploadedStoredName).catch(() => undefined);
    } else {
      await unlinkLocalFile(filePath);
    }
    const message = err instanceof Error ? err.message : "";
    if (message === "File type not allowed") {
      return NextResponse.json({ error: message }, { status: 422 });
    }
    if (message.includes("exceeds")) {
      return NextResponse.json({ error: "Upload exceeds the 500 MB limit" }, { status: 413 });
    }
    console.error("[Upload] request failed", err);
    return NextResponse.json({ error: "File upload failed" }, { status: 500 });
  }
}
