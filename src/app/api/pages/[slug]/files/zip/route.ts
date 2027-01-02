import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import db from "@/lib/db";
import { rateLimit } from "@/lib/rateLimiter";
import { isAuthorizedForPage, unauthorizedResponse, validateSlugParam } from "@/lib/apiHelpers";
import { getFromB2, hasB2Storage } from "@/lib/b2";
import { resolveUploadPath, statLocalUpload } from "@/lib/storage";
import { getPageRecord } from "@/lib/workspaceService";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 300;

interface RouteContext {
  params: Promise<{ slug: string }>;
}

interface StoredFileRow {
  fileId: string;
  originalName: string;
  storedName: string;
  size: number;
}

// Standard IEEE 802.3 CRC-32 lookup table (avoids Node version assumptions)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32Update(crc: number, buf: Uint8Array): number {
  let c = (crc ^ 0xffffffff) >>> 0;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function getDosDateTime(date = new Date()): { time: number; dosDate: number } {
  const year = Math.max(1980, date.getUTCFullYear());
  const time =
    ((date.getUTCHours() & 0x1f) << 11) |
    ((date.getUTCMinutes() & 0x3f) << 5) |
    ((date.getUTCSeconds() >> 1) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getUTCMonth() + 1) & 0x0f) << 5) |
    (date.getUTCDate() & 0x1f);
  return { time, dosDate };
}

function sanitizeArchiveName(name: string, used: Set<string>): string {
  const clean = path.posix
    .basename(name.replace(/\\/g, "/"))
    .replace(/[\x00-\x1f]/g, "_") || "file";
  if (!used.has(clean)) {
    used.add(clean);
    return clean;
  }
  const dot = clean.lastIndexOf(".");
  const base = dot > 0 ? clean.slice(0, dot) : clean;
  const ext = dot > 0 ? clean.slice(dot) : "";
  let idx = 2;
  while (used.has(`${base} (${idx})${ext}`)) {
    idx++;
  }
  const candidate = `${base} (${idx})${ext}`;
  used.add(candidate);
  return candidate;
}

interface CentralDirRecord {
  nameBuf: Buffer;
  crc: number;
  size: number;
  localOffset: number;
  time: number;
  dosDate: number;
}

/**
 * GET /api/pages/[slug]/files/zip
 * Streams a PKZIP STORE archive directly chunk-by-chunk without buffering
 * multi-hundred-MB files in server or browser RAM.
 */
export async function GET(req: NextRequest, ctx: RouteContext) {
  const limited = await rateLimit(req, "general");
  if (limited) return limited;

  const { slug } = await ctx.params;
  const invalidSlug = validateSlugParam(slug);
  if (invalidSlug) return invalidSlug;

  const page = await getPageRecord(slug);
  if (!page) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  if (
    !(await isAuthorizedForPage(req, slug, Boolean(page.isProtected), {
      allowQueryToken: true,
      expectedTokenVersion: Number(page.tokenVersion ?? 1),
    }))
  ) {
    return unauthorizedResponse();
  }

  const includeNotes = req.nextUrl.searchParams.get("includeNotes") === "1";
  const fileRows = (await db
    .prepare(
      `SELECT fileId, originalName, storedName, size FROM files WHERE slug = ? ORDER BY uploadedAt DESC`
    )
    .all(slug)) as StoredFileRow[];

  if (!includeNotes && fileRows.length === 0) {
    return NextResponse.json({ error: "No files to download" }, { status: 404 });
  }

  const archiveFilename = `${slug}-${includeNotes ? "full-export" : "files"}.zip`;
  const usedNames = new Set<string>();
  const { time, dosDate } = getDosDateTime();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let offset = 0;
      const centralDir: CentralDirRecord[] = [];

      const enqueueBuf = (buf: Uint8Array) => {
        controller.enqueue(buf);
        offset += buf.byteLength;
      };

      const writeZipEntry = async (
        archivePath: string,
        sourceStream: AsyncIterable<Uint8Array> | Buffer
      ) => {
        const nameBuf = Buffer.from(archivePath, "utf8");
        const localOffset = offset;

        // PKZIP Local File Header (STORE + bit 3 data descriptor + bit 11 UTF-8)
        const lfh = Buffer.alloc(30);
        lfh.writeUInt32LE(0x04034b50, 0);
        lfh.writeUInt16LE(20, 4);
        lfh.writeUInt16LE(0x0808, 6);
        lfh.writeUInt16LE(0, 8);
        lfh.writeUInt16LE(time, 10);
        lfh.writeUInt16LE(dosDate, 12);
        lfh.writeUInt32LE(0, 14);
        lfh.writeUInt32LE(0, 18);
        lfh.writeUInt32LE(0, 22);
        lfh.writeUInt16LE(nameBuf.length, 26);
        lfh.writeUInt16LE(0, 28);

        enqueueBuf(lfh);
        enqueueBuf(nameBuf);

        let crc = 0;
        let size = 0;

        if (Buffer.isBuffer(sourceStream)) {
          crc = crc32Update(crc, sourceStream);
          size = sourceStream.byteLength;
          enqueueBuf(sourceStream);
        } else {
          for await (const rawChunk of sourceStream) {
            const chunk =
              rawChunk instanceof Uint8Array ? rawChunk : new Uint8Array(rawChunk);
            crc = crc32Update(crc, chunk);
            size += chunk.byteLength;
            enqueueBuf(chunk);
          }
        }

        // Data Descriptor (PK\x07\x08)
        const dd = Buffer.alloc(16);
        dd.writeUInt32LE(0x08074b50, 0);
        dd.writeUInt32LE(crc >>> 0, 4);
        dd.writeUInt32LE(size >>> 0, 8);
        dd.writeUInt32LE(size >>> 0, 12);
        enqueueBuf(dd);

        centralDir.push({ nameBuf, crc, size, localOffset, time, dosDate });
      };

      try {
        if (includeNotes) {
          usedNames.add(`${slug}-notes.md`);
          await writeZipEntry(
            `${slug}-notes.md`,
            Buffer.from(page.content ?? "", "utf8")
          );

          usedNames.add("README.txt");
          const readmeText = [
            "=====================================================",
            `FileShare Workspace Export: /s/${slug}`,
            `Exported on: ${new Date().toISOString()}`,
            "=====================================================",
            "",
            `Contents:`,
            `- ${slug}-notes.md: Notes and formatted text`,
            `- files/: Attached files`,
            "",
            "DATA RETENTION NOTICE:",
            "Inactive workspaces and files may be removed after 30 days.",
            "This archive contains your offline backup.",
            "=====================================================",
            "",
          ].join("\n");
          await writeZipEntry("README.txt", Buffer.from(readmeText, "utf8"));
        }

        for (const f of fileRows) {
          if (req.signal.aborted) break;
          const resolved = resolveUploadPath(f.storedName);
          if (!resolved) continue;

          const cleanEntryName = sanitizeArchiveName(f.originalName, usedNames);
          const entryPath = includeNotes ? `files/${cleanEntryName}` : cleanEntryName;
          const localStat = await statLocalUpload(resolved.filePath);

          if (localStat) {
            const nodeStream = fs.createReadStream(resolved.filePath, {
              highWaterMark: 64 * 1024,
            });
            await writeZipEntry(entryPath, nodeStream);
          } else if (hasB2Storage()) {
            const b2Data = await getFromB2(resolved.safeName);
            if (b2Data) {
              const iterable =
                b2Data.stream instanceof Readable
                  ? b2Data.stream
                  : (Readable.fromWeb(
                      b2Data.stream as unknown as import("stream/web").ReadableStream
                    ) as AsyncIterable<Uint8Array>);
              await writeZipEntry(entryPath, iterable);
            }
          }
        }

        // Write Central Directory Records
        const cdStart = offset;
        for (const rec of centralDir) {
          const cdh = Buffer.alloc(46);
          cdh.writeUInt32LE(0x02014b50, 0);
          cdh.writeUInt16LE(20, 4);
          cdh.writeUInt16LE(20, 6);
          cdh.writeUInt16LE(0x0808, 8);
          cdh.writeUInt16LE(0, 10);
          cdh.writeUInt16LE(rec.time, 12);
          cdh.writeUInt16LE(rec.dosDate, 14);
          cdh.writeUInt32LE(rec.crc >>> 0, 16);
          cdh.writeUInt32LE(rec.size >>> 0, 20);
          cdh.writeUInt32LE(rec.size >>> 0, 24);
          cdh.writeUInt16LE(rec.nameBuf.length, 28);
          cdh.writeUInt16LE(0, 30);
          cdh.writeUInt16LE(0, 32);
          cdh.writeUInt16LE(0, 34);
          cdh.writeUInt16LE(0, 36);
          cdh.writeUInt32LE(0, 38);
          cdh.writeUInt32LE(rec.localOffset >>> 0, 42);
          enqueueBuf(cdh);
          enqueueBuf(rec.nameBuf);
        }

        const cdSize = offset - cdStart;
        const eocd = Buffer.alloc(22);
        eocd.writeUInt32LE(0x06054b50, 0);
        eocd.writeUInt16LE(0, 4);
        eocd.writeUInt16LE(0, 6);
        eocd.writeUInt16LE(centralDir.length, 8);
        eocd.writeUInt16LE(centralDir.length, 10);
        eocd.writeUInt32LE(cdSize >>> 0, 12);
        eocd.writeUInt32LE(cdStart >>> 0, 16);
        eocd.writeUInt16LE(0, 20);
        enqueueBuf(eocd);

        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  const safeDispositionName =
    archiveFilename.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_") || "export.zip";

  return new NextResponse(stream, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${safeDispositionName}"; filename*=UTF-8''${encodeURIComponent(archiveFilename)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
