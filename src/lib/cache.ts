/**
 * Process-local bounded TTL-LRU cache & single-flight request deduplicator.
 *
 * Designed for Next.js Node runtimes:
 * - Bounded capacity prevents unbounded memory growth under churn.
 * - Explicit TTL expiration + mutation-time invalidation prevent stale reads.
 * - `dedupeInFlight` coalesces concurrent identical async calls onto one shared
 *   promise so bursty traffic does not multiply identical DB/storage work.
 * - Database constraints remain the final source of truth for writes.
 */

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

export class TtlLruCache<V> {
  private readonly store = new Map<string, CacheEntry<V>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;

  constructor(options: { maxEntries: number; defaultTtlMs: number }) {
    this.maxEntries = Math.max(1, options.maxEntries);
    this.defaultTtlMs = Math.max(1, options.defaultTtlMs);
  }

  get(key: string): V | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;

    if (Date.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh insertion order for LRU eviction.
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: V, ttlMs = this.defaultTtlMs): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: Date.now() + Math.max(1, ttlMs),
    });
  }

  delete(key: string): void {
    this.store.delete(key);
  }

  clear(): void {
    this.store.clear();
  }

  get size(): number {
    return this.store.size;
  }
}

const globalForCache = globalThis as unknown as {
  __fileshareInFlight?: Map<string, Promise<unknown>>;
};

const inFlightRequests =
  globalForCache.__fileshareInFlight ??
  (globalForCache.__fileshareInFlight = new Map<string, Promise<unknown>>());

/**
 * Coalesces concurrent identical async work by key so simultaneous requests
 * share one execution instead of firing duplicate database queries.
 */
export function dedupeInFlight<T>(key: string, work: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const promise = (async () => {
    try {
      return await work();
    } finally {
      inFlightRequests.delete(key);
    }
  })();

  inFlightRequests.set(key, promise);
  return promise;
}

/**
 * Reads from `cache` on hit; on miss coalesces concurrent misses with
 * `dedupeInFlight` and stores the resolved result when `shouldCache` passes.
 */
export async function getCachedOrFetch<T>(
  cache: TtlLruCache<T>,
  cacheKey: string,
  fetcher: () => Promise<T>,
  options?: { ttlMs?: number; shouldCache?: (val: T) => boolean }
): Promise<T> {
  const hit = cache.get(cacheKey);
  if (hit !== undefined) {
    return hit;
  }

  return dedupeInFlight(`cache:${cacheKey}`, async () => {
    const secondCheck = cache.get(cacheKey);
    if (secondCheck !== undefined) {
      return secondCheck;
    }

    const value = await fetcher();
    if (!options?.shouldCache || options.shouldCache(value)) {
      cache.set(cacheKey, value, options?.ttlMs);
    }
    return value;
  });
}
