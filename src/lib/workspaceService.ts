import db from "@/lib/db";
import { dedupeInFlight, getCachedOrFetch, TtlLruCache } from "@/lib/cache";
import { generateSlug } from "@/lib/slugGenerator";
import { parseUtcSeconds } from "@/lib/apiHelpers";
import { scheduleRetentionCleanup } from "@/lib/retention";

export interface PageSummary {
  slug: string;
  isProtected: number;
  tokenVersion?: number;
}

export interface PageRecord extends PageSummary {
  content: string | null;
}

export interface FormattedFileItem {
  fileId: string;
  originalName: string;
  mimetype: string;
  size: number;
  downloadURL: string;
  uploadedAt: { seconds: number } | null;
}

interface RawFileRow {
  fileId: string;
  originalName: string;
  storedName: string;
  mimetype: string;
  size: number;
  downloadURL: string;
  uploadedAt: string | null;
}

// Keep hot metadata in bounded TTL-LRU caches on globalThis to survive Next HMR reloads.
const globalForService = globalThis as unknown as {
  __fileshareServiceCaches?: {
    slugExists: TtlLruCache<boolean>;
    reservedSlugs: TtlLruCache<boolean>;
    pageSummary: TtlLruCache<PageSummary | null>;
    pageContent: TtlLruCache<PageRecord | null>;
    fileList: TtlLruCache<FormattedFileItem[]>;
    redirects: TtlLruCache<string | null>;
  };
};

const caches =
  globalForService.__fileshareServiceCaches ??
  (globalForService.__fileshareServiceCaches = {
    slugExists: new TtlLruCache<boolean>({ maxEntries: 3000, defaultTtlMs: 15_000 }),
    reservedSlugs: new TtlLruCache<boolean>({ maxEntries: 1000, defaultTtlMs: 10_000 }),
    pageSummary: new TtlLruCache<PageSummary | null>({ maxEntries: 1000, defaultTtlMs: 15_000 }),
    pageContent: new TtlLruCache<PageRecord | null>({ maxEntries: 500, defaultTtlMs: 10_000 }),
    fileList: new TtlLruCache<FormattedFileItem[]>({ maxEntries: 500, defaultTtlMs: 10_000 }),
    redirects: new TtlLruCache<string | null>({ maxEntries: 1000, defaultTtlMs: 30_000 }),
  });

/**
 * Checks whether a slug is already taken, coalescing concurrent lookups and
 * serving hot checks from memory. Database PK constraints still arbitrate writes.
 */
export async function checkSlugAvailability(slug: string): Promise<boolean> {
  const exists = await getCachedOrFetch(
    caches.slugExists,
    slug,
    async () => {
      const row = await db.prepare("SELECT slug FROM pages WHERE slug = ?").get(slug);
      return Boolean(row);
    },
    { ttlMs: 15_000 }
  );
  return !exists;
}

/**
 * Generates an unused random slug using batched DB queries (`WHERE slug IN (...)`)
 * and short-lived in-memory reservations so concurrent callers never collide on the same suggestion.
 */
export async function generateAvailableSlug(rawPrefix = ""): Promise<string> {
  const cleanPrefix = rawPrefix.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 16);
  const BATCH_SIZE = 8;

  try {
    for (let round = 0; round < 3; round++) {
      const candidates: string[] = [];
      const seen = new Set<string>();

      while (candidates.length < BATCH_SIZE) {
        const base = generateSlug();
        const candidate = cleanPrefix ? `${cleanPrefix}-${base}` : base;
        if (seen.has(candidate) || caches.reservedSlugs.get(candidate) || caches.slugExists.get(candidate)) {
          continue;
        }
        seen.add(candidate);
        candidates.push(candidate);
      }

      const placeholders = candidates.map(() => "?").join(", ");
      const existingRows = (await db
        .prepare(`SELECT slug FROM pages WHERE slug IN (${placeholders})`)
        .all(...candidates)) as Array<{ slug: string }>;

      const taken = new Set(existingRows.map((r) => r.slug));
      for (const s of taken) {
        caches.slugExists.set(s, true);
      }

      const freeCandidate = candidates.find((c) => !taken.has(c));
      if (freeCandidate) {
        caches.reservedSlugs.set(freeCandidate, true);
        caches.slugExists.set(freeCandidate, false);
        return freeCandidate;
      }
    }
  } catch {
    // Fall back to unique suffix on transient DB error
  }

  const uniqueSuffix = Math.floor(Math.random() * 9000 + 1000);
  const fallback = cleanPrefix
    ? `${cleanPrefix}-${generateSlug()}-${uniqueSuffix}`
    : `${generateSlug()}-${uniqueSuffix}`;
  caches.reservedSlugs.set(fallback, true);
  return fallback;
}

/** Fetches minimal workspace protection metadata (`slug`, `isProtected`, `tokenVersion`) using TTL cache + single-flight. */
export async function getPageSummary(slug: string): Promise<PageSummary | null> {
  scheduleRetentionCleanup();
  return getCachedOrFetch(
    caches.pageSummary,
    slug,
    async () => {
      const row = (await db
        .prepare("SELECT slug, isProtected, tokenVersion FROM pages WHERE slug = ?")
        .get(slug)) as PageSummary | undefined;
      if (!row) return null;
      const summary: PageSummary = {
        slug: row.slug,
        isProtected: row.isProtected,
        tokenVersion: Number(row.tokenVersion ?? 1),
      };
      caches.slugExists.set(slug, true);
      return summary;
    },
    { ttlMs: 15_000, shouldCache: (val) => val !== null }
  );
}

/** Fetches workspace content + protection status using TTL cache + single-flight. */
export async function getPageRecord(slug: string): Promise<PageRecord | null> {
  return getCachedOrFetch(
    caches.pageContent,
    slug,
    async () => {
      const row = (await db
        .prepare("SELECT slug, content, isProtected, tokenVersion FROM pages WHERE slug = ?")
        .get(slug)) as PageRecord | undefined;
      if (!row) return null;
      const normalized: PageRecord = {
        slug: row.slug,
        content: row.content,
        isProtected: row.isProtected,
        tokenVersion: Number(row.tokenVersion ?? 1),
      };
      caches.slugExists.set(slug, true);
      caches.pageSummary.set(slug, {
        slug: normalized.slug,
        isProtected: normalized.isProtected,
        tokenVersion: normalized.tokenVersion,
      });
      return normalized;
    },
    { ttlMs: 10_000, shouldCache: (val) => val !== null }
  );
}

/** Provisions a public workspace row idempotently with in-flight deduplication. */
export async function ensurePublicPageExists(slug: string, starterContent = ""): Promise<PageSummary> {
  const cached = await getPageSummary(slug);
  if (cached) return cached;

  return dedupeInFlight(`provision:${slug}`, async () => {
    const again = await getPageSummary(slug);
    if (again) return again;

    await db
      .prepare("INSERT OR IGNORE INTO pages (slug, content, isProtected, tokenVersion) VALUES (?, ?, 0, 1)")
      .run(slug, starterContent);

    const fresh = (await db
      .prepare("SELECT slug, isProtected, tokenVersion FROM pages WHERE slug = ?")
      .get(slug)) as PageSummary | undefined;
    const record: PageSummary = {
      slug,
      isProtected: fresh ? Number(fresh.isProtected) : 0,
      tokenVersion: fresh ? Number(fresh.tokenVersion ?? 1) : 1,
    };
    caches.slugExists.set(slug, true);
    caches.pageSummary.set(slug, record);
    caches.pageContent.delete(slug);
    return record;
  });
}

/** Lists formatted files for a workspace using short-TTL cache + single-flight coalescing. */
export async function listFilesForPage(slug: string): Promise<FormattedFileItem[]> {
  return getCachedOrFetch(
    caches.fileList,
    slug,
    async () => {
      const files = (await db
        .prepare(
          `SELECT fileId, originalName, storedName, mimetype, size, downloadURL, uploadedAt
           FROM files
           WHERE slug = ?
           ORDER BY uploadedAt DESC`
        )
        .all(slug)) as RawFileRow[];

      return files.map((f) => ({
        fileId: f.fileId,
        originalName: f.originalName,
        mimetype: f.mimetype,
        size: f.size,
        downloadURL: f.downloadURL,
        uploadedAt: f.uploadedAt ? { seconds: parseUtcSeconds(f.uploadedAt) } : null,
      }));
    },
    { ttlMs: 10_000 }
  );
}

/** Resolves renamed workspace redirect target with caching + single-flight deduplication. */
export async function getPageRedirectTarget(oldSlug: string): Promise<string | null> {
  return getCachedOrFetch(
    caches.redirects,
    oldSlug,
    async () => {
      try {
        const row = (await db
          .prepare("SELECT newSlug FROM redirects WHERE oldSlug = ?")
          .get(oldSlug)) as { newSlug?: string } | undefined;
        return row?.newSlug ?? null;
      } catch {
        return null;
      }
    },
    { ttlMs: 30_000 }
  );
}

/** Cache invalidation helpers invoked immediately after mutations. */
export function invalidatePageCaches(slug: string): void {
  caches.pageSummary.delete(slug);
  caches.pageContent.delete(slug);
  caches.slugExists.delete(slug);
}

export function invalidateFileListCache(slug: string): void {
  caches.fileList.delete(slug);
}

export function markSlugCreated(slug: string, isProtected: number, content = "", tokenVersion = 1): void {
  caches.slugExists.set(slug, true);
  caches.reservedSlugs.delete(slug);
  caches.redirects.delete(slug);
  caches.pageSummary.set(slug, { slug, isProtected, tokenVersion });
  caches.pageContent.set(slug, { slug, content, isProtected, tokenVersion });
}

/** Refreshes cached note content without clobbering concurrent protection updates. */
export function updateCachedPageContent(slug: string, content: string): void {
  const currentSummary = caches.pageSummary.get(slug);
  if (currentSummary) {
    caches.pageContent.set(slug, {
      slug,
      content,
      isProtected: currentSummary.isProtected,
      tokenVersion: currentSummary.tokenVersion,
    });
  } else {
    caches.pageContent.delete(slug);
  }
}

export function recordSlugRenameCaches(oldSlug: string, newSlug: string): void {
  invalidatePageCaches(oldSlug);
  invalidateFileListCache(oldSlug);
  caches.redirects.set(oldSlug, newSlug);

  invalidatePageCaches(newSlug);
  invalidateFileListCache(newSlug);
  caches.slugExists.set(newSlug, true);
}
