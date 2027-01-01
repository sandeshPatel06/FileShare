# Changelog

All notable changes to FileShare are documented here.

## 2027-01-01

### Added & Improved — UI/UX Design System, Motion & Accessibility

- **8px Spacing Grid & 4-Tier Type Scale:** Standardized layout rhythm across landing, workspace, guide, resources, and legal pages on an 8px baseline and locked typography strictly to `text-xs`, `text-sm`, `text-xl`, and `text-4xl`.
- **3-Layer Liquid Glass & Ambient Light:** Added `.glass-layer-1|2|3` depth tiers, `<AmbientBackground />` multi-orb glow, and unified `<SiteHeader />`.
- **Unified Dark & Light Color System:** Refactored dark (`#080b10` Obsidian canvas) and light (`#f4f7fb` Frosted Paper) semantic tokens in `src/app/globals.css`, added WCAG AA primary button tokens (`--btn-primary-bg: #047857`), strengthened glass/outline borders (`--glass-*-border`, `--border-color`), and removed ad-hoc Tailwind palette classes.
- **Interactive Micro-Animations & Usability Fixes:**
  - Added `<SearchExpand />`, `<GlidingTabs />` (2D pill glide with wrap support), `<SquashToggle />`, `<FloatingMenu />` (origin-aware portal with unified outside-click & `Escape` closing), magnetic `<Button />`, button-to-progress ZIP download in `FilePanel`, velocity-tilt file/QR cards, `<HoldConfirmButton />`, and `<LiquidFavoriteButton />`.
  - Standardized motion tokens (`--ease-spring`, `--duration-fast`, `--duration-normal`, `--duration-slow`), added smooth `<details>` accordion reveals, toast stack caps (max 3) with hover/focus pause in `Toast.tsx`, removed distracting continuous bounce/pulse loops, and ensured `prefers-reduced-motion` compliance.
  - Fixed hidden/clipped buttons on mobile (`FileCard`, `FilePanel`, `TextEditor` wrapped toolbars, `LandingPage` 320px header, `ProjectsClient`), eliminated nested scrollbars inside modals (`Modal`, `RecentSpacesModal`, `FilePreviewModal`), fixed `SlugBar` keyboard-shortcuts anchor (`#section-9`), and guarded against duplicate hero/password submissions.

### Added & Improved — System Architecture, Caching & Database Reliability

- **Reusable Backend Modules:** Extracted `src/lib/cache.ts` (`TtlLruCache`, `dedupeInFlight`, `getCachedOrFetch`), `src/lib/workspaceService.ts`, `src/lib/apiHelpers.ts`, and `src/lib/storage.ts`.
- **Database Transactions & Indexing:** Added `pgReadyPromise` startup sync (preventing cold-start table creation races), composite index `idx_files_slug_uploadedAt` on `files(slug, uploadedAt DESC)`, `db.transaction()` (PostgreSQL `BEGIN`/`COMMIT`/`ROLLBACK` and mutex-serialized SQLite `BEGIN IMMEDIATE`), and `db.ping()` / `db.getBackend()` on `/api/health`. Resolves the `2026-10-14` cross-table rename transaction follow-up.
- **Intelligent Deduplication & Caching:** Coalesced concurrent identical DB reads via `dedupeInFlight()`, switched `?new=true` random slug generation from sequential lookups to 1 batched `WHERE slug IN (...)` query with short-lived slug reservation, added bounded TTL-LRU caches with write-through invalidation, pinned `rateLimiter` buckets on `globalThis`, and added client `AbortController` + in-flight guards in `usePageContent`, `useFileList`, and `RenameSlugModal`.
- **Serverless Storage Parity & Timeouts:** Fixed upload directory divergence (`cwd/uploads` vs serverless `/tmp/uploads`) via `storage.ts`, migrated sync `fs.*Sync` calls on request paths to async `fs.promises`, and added `AbortSignal.timeout(15000)` on Backblaze B2 deletes.
- **Documentation:** Added [`ARCHITECTURE.md`](./ARCHITECTURE.md) and updated [`AGENTS.md`](./AGENTS.md) and [`README.md`](./README.md).

### Added & Improved — SEO, Social Cards, Crawlers & AI Discovery

- **Open Graph & Schema Accuracy:** Standardized `1200×630` preview metadata (`buildPageMetadata` in `src/lib/seo.ts`), added shared dynamic `opengraph-image` + `twitter-image` generators (`src/lib/ogCard.tsx`) for `/guide`, `/resources`, `/about`, and `/resources/[slug]`, fixed `Organization`/`TechArticle` logo image dimensions (`icon-512.png`), switched `/blog` redirect to permanent HTTP `308`, and added visible breadcrumbs + `BreadcrumbList` / `CollectionPage` JSON-LD across static and editorial pages.
- **Crawler & Discovery Infrastructure:** Updated `robots.ts` to allow search engines and AI search/live-assistant fetchers (`OAI-SearchBot`, `ChatGPT-User`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`), block AI training bots (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`, `Bytespider`), and disallow `/api/`, `/s/`, `/projects/`, and `/refund`.
- **Sitemaps, Feed & Security Metadata:** Added `/sitemap-index.xml`, `/sitemap-pages.xml`, `/sitemap-posts.xml`, `/sitemap-images.xml`, RSS 2.0 `/feed.xml` (with `<link rel="alternate">` in `layout.tsx`), expanded `public/llms.txt`, dynamic `/llms-full.txt`, RFC 9116 `public/.well-known/security.txt`, `public/humans.txt`, and `X-Robots-Tag` headers in `next.config.ts` and `public/_headers`.

### Developer Experience

- Added Android/Termux `make dev` compatibility in `next.config.ts` (ESM `configDir` fallback) and `package.json` (`--webpack` flag when `process.platform === "android"`).

---

## 2026-10-14

### Fixed

- Prevented workspace deletion from leaving orphaned files on local disk or Backblaze B2.
- Kept deletion errors generic at the API boundary instead of exposing database or filesystem details.
- Documented the initial deployment, upload, export, authentication, redirect, and design-token behavior in `AGENTS.md`.

### Improved

- Hardened the Render deployment script with Node preflight checks, writable storage checks, dependency retry, timed stages, and `.next/BUILD_ID` verification.
- Migrated the Next.js 16 host redirect entrypoint from deprecated `middleware.ts` to `proxy.ts`.
- Excluded streaming uploads from the proxy matcher and configured the 520 MB proxy body limit.
- Enforced the upload MIME allowlist with staged-file cleanup on rejection.
- Added Render health-check configuration and disabled telemetry during deployment builds.

### Review Notes (as of 2026-10-14)

- Collaboration remains last-write-wins with a short local-edit conflict window; it is not a CRDT.
- SSE fan-out and rate limiting remain process-local and are not shared across multiple service instances.
- Rename operations lacked a cross-database transaction at the time (resolved in `2027-01-01`).
- Browser ZIP export loads selected files into client memory before compression, so very large vault exports can pressure the browser.

### Verification

- `bash -n deploy.sh`
- `npx tsc --noEmit`
- `npx eslint .`
