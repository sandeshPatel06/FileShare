# FileShare Architecture & System Design Guide

> Technical reference for human engineers and AI coding agents working on `FileShare`.
> See [AGENTS.md](./AGENTS.md) for hard guardrails and pre-commit rules.

---

## 1. High-Level Overview

FileShare is a **zero-registration** real-time Markdown workspace and 500 MB file-sharing vault running on **Next.js 16 (App Router)**, **React 19**, **TypeScript 5**, and **Node.js**.

```
Client Browser
  ├── Landing / Hubs / Docs ──▶ App Router SSR + Client Launchers
  └── Workspace (/s/[slug])
        ├── TextEditor ───────▶ PATCH /api/pages/[slug]/content ──▶ DB + pageEvents ──▶ SSE Fan-out
        ├── FilePanel (XHR) ──▶ POST /api/pages/[slug]/files/upload (busboy) ──▶ Storage + DB + SSE
        ├── usePageContent ───▶ pageEventsClient (1 EventSource/tab) ◀── GET /api/pages/[slug]/events
        └── useFileList ──────▶ GET /api/pages/[slug]/files (index-ordered + cached)
```

---

## 2. Predictable Module Ownership (`src/`)

Every layer has a clear home to prevent route handlers or UI components from accumulating business or persistence logic:

| Layer | Location | Responsibilities |
|---|---|---|
| **App Routes / SSR** | `src/app/**/page.tsx`, `opengraph-image.tsx` | SSR metadata, `/s/[slug]` provisioning, `308` `/blog` redirect, marketing/docs & `1200×630` OG cards |
| **API Route Handlers** | `src/app/api/**/route.ts` | HTTP boundary: rate limits, request parsing, auth guard, delegating to domain/storage |
| **SEO & Discovery Routes** | `sitemap*.xml`, `feed.xml`, `llms-full.txt`, `robots.ts` | Search/AI crawler rules, XML sitemaps, RSS 2.0 feed, RFC 9116 `.well-known/security.txt`, `llms.txt` |
| **Shared SEO & Feed Helpers** | `src/lib/seo.ts`, `src/lib/ogCard.tsx`, `src/lib/sitemaps.ts` | Canonical URL enforcement, `buildPageMetadata()`, `ImageResponse` card helper, XML serializers |
| **Workspace Domain** | `src/lib/workspaceService.ts` | Cached slug availability, batched slug generation, page/file queries, cache invalidation |
| **Caching & Coalescing** | `src/lib/cache.ts` | `TtlLruCache<V>`, `dedupeInFlight()`, `getCachedOrFetch()` |
| **DB Abstraction** | `src/lib/db.ts` | Hybrid adapter (`pg` -> `better-sqlite3` -> memory), `db.transaction()`, `ping()` |
| **HTTP & Auth Helpers** | `src/lib/apiHelpers.ts` | Token extraction, `isAuthorizedForPage()`, `parseValidatedJson()`, `parseUtcSeconds()` |
| **Storage Layer** | `src/lib/storage.ts` & `src/lib/b2.ts` | Runtime dir resolution (`cwd` vs serverless `/tmp`), safe path resolution, async local + B2 I/O |
| **Security & Validation** | `src/lib/jwt.ts`, `src/lib/validators.ts`, `src/lib/rateLimiter.ts` | HS256 24h slug-scoped JWTs, Zod schemas + MIME allowlist, `globalThis`-pinned rate limiters |
| **Real-time Bus** | `src/lib/events.ts`, `src/lib/pageEventsClient.ts` | Server `EventEmitter` singleton (`pageEvents`); client single-EventSource-per-tab multiplexer |
| **Client Hooks** | `src/hooks/` | `usePageContent`, `useFileList`, `useRecentSpaces` |
| **UI Components** | `src/components/` & `src/components/ui/` | Workspace views, modals (`Modal`), design-system controls (`Button`, `GlidingTabs`, etc.) |
| **Edge Proxy** | `src/proxy.ts` & `scripts/_worker.js` | Legacy domain 301 redirect (bypassing large upload routes); Cloudflare Pages proxy |

---

## 3. Database Layer & Reliability (`src/lib/db.ts`)

### 3.1 Hybrid Failover Chain

1. **PostgreSQL (`DATABASE_URL` set):** Pooled `pg.Pool` (`max: 10`, idle timeout `30s`, connect timeout `10s`) with `OID 1114` UTC parser override, one-shot `pgReadyPromise` awaited before queries (eliminating cold-start schema race conditions), and transient socket retry (`200ms`).
2. **SQLite (default local/single-node fallback):** `better-sqlite3` at `<runtimeRoot>/data/fileshare.db` with `WAL`, `synchronous = NORMAL`, `temp_store = MEMORY`, `64MB` cache, and `foreign_keys = ON`.
3. **In-Memory Fallback:** `globalThis.__fileshareMemoryStore` if native SQLite is unavailable (non-durable dev/edge fallback). Supports SQL pattern compatibility including batched `WHERE slug IN (...)`.

### 3.2 Logical Schema & Indexes

- **`pages`**: `slug` (PK), `content`, `isProtected` (`0|1`), `passwordHash`, `createdAt`, `updatedAt`
- **`files`**: `fileId` (PK), `slug` (FK -> `pages.slug` `ON DELETE CASCADE ON UPDATE CASCADE`), `originalName`, `storedName`, `mimetype`, `size`, `downloadURL`, `uploadedAt`
- **`redirects`**: `oldSlug` (PK), `newSlug`, `createdAt`

**Indexes:**
- `idx_files_slug` on `files(slug)`
- `idx_files_slug_uploadedAt` on `files(slug, uploadedAt DESC)` — keeps sorted file-vault queries index-backed
- `idx_files_storedName` on `files(storedName)` — O(1) lookup for `/api/uploads/[filename]`
- `idx_redirects_oldSlug` on `redirects(oldSlug)`

### 3.3 Transactions (`db.transaction`)

- **`PATCH /api/pages/[slug]/rename`**: Atomically updates `pages`, `files`, and `redirects` inside `db.transaction(tx)` (`BEGIN` / `COMMIT` / `ROLLBACK` on Postgres; mutex-serialized `BEGIN IMMEDIATE` on SQLite).
- **`DELETE /api/pages/[slug]`**: Atomically removes `files` and `pages` rows before cleaning up local + Backblaze B2 objects asynchronously.

---

## 4. Request Deduplication & Caching Strategy

Implemented cleanly in `src/lib/cache.ts` + `src/lib/workspaceService.ts` with zero external infrastructure dependencies:

1. **In-Flight Coalescing (`dedupeInFlight`):**
   Concurrent identical misses (e.g., simultaneous `GET /api/pages/create?slug=...`, initial `/api/pages/[slug]` loads, or parallel page provisioning for the same slug) share one underlying DB promise.
2. **Bounded TTL-LRU Caches (`TtlLruCache`):**
   - `slugExists` (`maxEntries: 3000`, `15s` TTL)
   - `reservedSlugs` (`maxEntries: 1000`, `10s` TTL) — prevents suggesting the same candidate slug to overlapping `?new=true` callers
   - `pageSummary` (`maxEntries: 1000`, `15s` TTL) — caches `{ slug, isProtected }` to cut repeated auth pre-checks on writes, SSE connections, and downloads
   - `pageContent` (`maxEntries: 500`, `10s` TTL)
   - `fileList` (`maxEntries: 500`, `10s` TTL)
   - `redirects` (`maxEntries: 1000`, `30s` TTL)
3. **Batched Slug Generation (`GET /api/pages/create?new=true`):**
   Replaces up to 15 sequential `SELECT 1` DB round-trips with batches of 8 candidates verified in one `WHERE slug IN (?, ..., ?)` query.
4. **Strict Write-Through Invalidation & Authoritative DB Writes:**
   - Every mutation (`POST /create`, `PATCH /content`, `PATCH /password`, `PATCH /rename`, `DELETE /[slug]`, `POST /upload`, `DELETE /files/[id]`) immediately updates or invalidates affected keys.
   - Mutating routes (`POST /create`, `PATCH /rename`) still verify/enforce DB primary keys and constraints directly (`INSERT OR IGNORE`, authoritative `SELECT`).
5. **Client-Side Deduplication:**
   - `pageEventsClient.ts` multiplexes multiple React hooks (`usePageContent` + `useFileList`) over a **single** `EventSource` per browser tab.
   - `usePageContent`, `useFileList`, `LandingPage`, and `RenameSlugModal` abort superseded/unmounted fetches via `AbortController` and suppress overlapping polling requests.

---

## 5. Auth, Rate Limits & File Vault Pipelines

- **Auth (`src/lib/apiHelpers.ts` + `src/lib/jwt.ts`)**: Public rooms need no token. Protected rooms issue a 24-hour HS256 JWT (`{ slug }`) from `POST /api/pages/[slug]/verify` (guarded by `verify` limiter `5/60s` + uniform `200ms` timing floor). Protected API handlers validate `Authorization: Bearer <token>` (plus `?token=` on SSE `events` and media `/api/uploads/[filename]` where browser headers aren't configurable).
- **Rate Limits (`src/lib/rateLimiter.ts`)**: `RateLimiterMemory` instances persisted on `globalThis`:
  - `verify`: `5 / 60s` per IP
  - `sensitive`: `30 / 60s` per IP (bcrypt cost-12 routes)
  - `upload`: `12 / 600s` per IP
  - `general`: `300 / 60s` per IP
- **Streaming File Pipeline (`files/upload` -> `/api/uploads/[filename]`)**:
  - `src/proxy.ts` excludes `POST /api/pages/*/files/upload` from middleware matcher so 500 MB bodies stream directly through `busboy` without buffering in proxy RAM.
  - Files persist to unified `getUploadsDir()` (`<cwd>/uploads` or `/tmp/uploads` serverless) using async `fs.promises` operations, optionally mirror to Backblaze B2 (`src/lib/b2.ts`), and stream out with RFC 7233 single-range (`206`) & XSS-safe `sandbox` disposition headers for HTML/SVG/JS uploads.

---

## 6. Environment Variables

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Prod recommended | `https://filesp.pages.dev` (prod fallback) | Canonical base URL & SEO links |
| `JWT_SECRET` | Yes (prod fails closed) | Dev fallback only | HS256 signing key for workspace JWTs |
| `NEXT_PUBLIC_DEFAULT_THEME` | No | `dark` / `system` | Initial theme preference |
| `DATABASE_URL` | Optional | SQLite local fallback | PostgreSQL connection string (`?sslmode=...`) |
| `B2_ENDPOINT`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`, `B2_REGION` | Optional | Local `uploads/` | Backblaze B2 S3-compatible object storage |
| `ALLOWED_DEV_ORIGINS` | Dev optional | `localhost` | Allowed origins in Next.js dev server |
| `NEXT_PUBLIC_ADS_SLOT_*` | Optional | Default IDs | Manual AdSense slots (editorial pages only) |

---

## 7. Known Architectural Trade-Offs & Scaling Notes

- **Single-Instance In-Memory State:** `pageEvents` (SSE pub/sub), `TtlLruCache`, and `RateLimiterMemory` live inside the Node process. In a horizontal multi-instance deployment, instances do not share caches, rate counters, or SSE broadcasts without backing them with Redis/external storage.
- **No End-to-End Encryption:** Notes and uploaded files are readable by the server runtime (protected rooms enforce server-side password hashing + JWT gating).
- **Last-Write-Wins Collaboration:** Real-time text sync uses full-document debounced saves plus client-side soft conflict detection (`2500ms` local edit window) rather than CRDT/OT state machines.

---

## 8. UI Design System, Motion & SEO Standards

- **Layout, Type & Surface Tokens (`src/app/globals.css`):**
  - 8px grid rhythm, `44px` (`min-h-11`) mobile touch controls, sticky `<SiteHeader />`, zero horizontal overflow down to `320px`, and single-scroll modals (no nested scrollbars).
  - Strictly 4 font sizes (`text-xs`, `text-sm`, `text-xl`, `text-4xl`).
  - Dual theme palette: **Obsidian Dark** (`#080b10`) and **Frosted Paper Light** (`#f4f7fb`), three glass elevation classes (`.glass-layer-1|2|3`), and WCAG AA primary button contrast (`--btn-primary-bg: #047857`).
- **Motion System:** Spring curves (`--ease-spring: cubic-bezier(0.22, 1, 0.36, 1)`) power tactile interactions (`SearchExpand`, `GlidingTabs`, `SquashToggle`, `FloatingMenu` with Escape/outside-click handling, `HoldConfirmButton`, `LiquidFavoriteButton`, `<details>` accordion reveal), with full `@media (prefers-reduced-motion: reduce)` fallbacks.
- **SEO & Discovery Separation:** Public documentation pages and editorial guides are indexed via `sitemap-index.xml` / `sitemap.xml` / `feed.xml` and open to search & live AI assistant fetchers (`OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`), while AI training bots (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`) are blocked and ephemeral workspaces (`/s/*`, `/projects/*`, `/api/*`, `/refund`) stay `noindex` + disallowed in `robots.txt`.
