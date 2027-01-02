import db from "@/lib/db";
import { removeStoredAsset } from "@/lib/storage";
import { invalidateFileListCache, invalidatePageCaches } from "@/lib/workspaceService";

const RETENTION_DAYS = 30;
const SWEEP_INTERVAL_MS = 6 * 60 * 60 * 1000; // Once per 6 hours per process
const BATCH_LIMIT = 50;

const globalForRetention = globalThis as unknown as {
  __fileshareRetentionState?: {
    lastRunAt: number;
    running: Promise<void> | null;
  };
};

const state =
  globalForRetention.__fileshareRetentionState ??
  (globalForRetention.__fileshareRetentionState = {
    lastRunAt: 0,
    running: null,
  });

/**
 * Removes workspaces (and their stored files/redirects) inactive for 30+ days,
 * aligning runtime storage behavior with the documented retention policy.
 */
export async function pruneExpiredWorkspaces(): Promise<number> {
  const cutoffIso = new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const backend = db.getBackend();

  let staleSlugs: string[] = [];
  if (backend === "pg") {
    const rows = (await db
      .prepare(
        `SELECT slug FROM pages WHERE "updatedAt" < CURRENT_TIMESTAMP - INTERVAL '30 days' LIMIT ?`
      )
      .all(BATCH_LIMIT)) as Array<{ slug: string }>;
    staleSlugs = rows.map((r) => r.slug).filter(Boolean);
  } else if (backend === "sqlite") {
    const rows = (await db
      .prepare(
        `SELECT slug FROM pages WHERE updatedAt < datetime('now', '-30 days') LIMIT ?`
      )
      .all(BATCH_LIMIT)) as Array<{ slug: string }>;
    staleSlugs = rows.map((r) => r.slug).filter(Boolean);
  } else {
    const rows = (await db
      .prepare(`SELECT slug, updatedAt FROM pages`)
      .all()) as Array<{ slug: string; updatedAt?: string }>;
    staleSlugs = rows
      .filter((r) => typeof r.updatedAt === "string" && r.updatedAt < cutoffIso)
      .slice(0, BATCH_LIMIT)
      .map((r) => r.slug);
  }

  if (staleSlugs.length === 0) return 0;

  let removedCount = 0;
  for (const slug of staleSlugs) {
    try {
      const files = (await db
        .prepare(`SELECT storedName FROM files WHERE slug = ?`)
        .all(slug)) as Array<{ storedName: string }>;

      await db.transaction(async (tx) => {
        await tx.prepare(`DELETE FROM files WHERE slug = ?`).run(slug);
        await tx.prepare(`DELETE FROM pages WHERE slug = ?`).run(slug);
      });

      invalidatePageCaches(slug);
      invalidateFileListCache(slug);
      await Promise.all(files.map(({ storedName }) => removeStoredAsset(storedName)));
      removedCount += 1;
    } catch (err) {
      console.warn(`[Retention] Failed to prune inactive workspace ${slug}:`, err);
    }
  }

  return removedCount;
}

/** Triggers a throttled, non-blocking retention sweep in the background. */
export function scheduleRetentionCleanup(): void {
  const now = Date.now();
  if (state.running || now - state.lastRunAt < SWEEP_INTERVAL_MS) {
    return;
  }
  state.lastRunAt = now;
  state.running = pruneExpiredWorkspaces()
    .then((count) => {
      if (count > 0) {
        console.info(`[Retention] Pruned ${count} inactive workspace(s) older than ${RETENTION_DAYS} days.`);
      }
    })
    .catch((err) => {
      console.warn("[Retention] Background cleanup skipped:", err);
    })
    .finally(() => {
      state.running = null;
    });
}
