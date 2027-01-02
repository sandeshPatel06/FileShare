# FileShare — Real-Time Notes & 500 MB File Sharing Vault

FileShare is a zero-registration web workspace for collaborative Markdown notes, Mermaid diagrams, QR cross-device handoffs, and streamed file sharing up to 500 MB per file—built with **Next.js 16 (App Router)**, **React 19**, **TypeScript 5**, **Tailwind CSS v4**, **PostgreSQL** / **SQLite (`better-sqlite3`)**, and **Backblaze B2**.

Live canonical site: **[https://filesp.pages.dev](https://filesp.pages.dev)**

---

## Features

- **Real-Time Live Sync:** Synchronizes Markdown notes across open tabs via a multiplexed single-`EventSource` Server-Sent Events (SSE) stream (`src/lib/pageEventsClient.ts`) with a 2.5s local-edit soft conflict guard.
- **500 MB Streaming File Vault:** Drag-and-drop or browse uploads streamed through `busboy` with live XHR progress %, speed, ETA, and MIME allowlist validation.
- **Cloud & Local Storage Parity:** Stores locally under `<cwd>/uploads` (or `/tmp/uploads` on serverless) and optionally mirrors to S3-compatible Backblaze B2 (`src/lib/b2.ts`), serving downloads with HTTP Range (`206`) and safe inline/attachment headers.
- **One-Click Formatting & Exports:** Deterministic client Markdown cleanup (`Cmd/Ctrl+Shift+F`), slash command menu (`/`), Mermaid diagrams, and export to `.md`, `.html`, `.pdf` print, `.png`, `.txt`, `.json`, or bundled `.zip`.
- **Optional Password Locking:** Protects individual workspaces with `bcrypt` cost-12 hashing and HS256 24-hour slug-scoped JWTs (`jose`), plus hold-to-confirm destructive actions and URL renaming with automatic 307 workspace redirects.
- **Liquid Glass & Responsive Design:** 8px grid alignment, strict 4-tier typography (`text-xs`, `text-sm`, `text-xl`, `text-4xl`), Obsidian Dark + Frosted Paper Light glass surface hierarchy, and `prefers-reduced-motion` spring animations.
- **Hybrid Database & Caching:** PostgreSQL (`pg` Pool) with SQLite (`better-sqlite3`) and in-memory fallbacks, `db.transaction()` atomicity, batched slug generation (`?new=true`), single-flight coalescing (`dedupeInFlight`), and bounded TTL-LRU caching (`src/lib/cache.ts`).
- **SEO, Crawler Policies & AI Discovery:** Multi-sitemap index (`sitemap-index.xml`), RSS feed (`feed.xml`), `robots.txt` separating search/live AI discovery from blocked training crawlers, dynamic `1200×630` Open Graph cards, `llms.txt` / `llms-full.txt`, RFC 9116 `/.well-known/security.txt`, and `humans.txt`.

---

## Documentation Index

| Document | Purpose |
|---|---|
| [`ARCHITECTURE.md`](./ARCHITECTURE.md) | System design, module ownership, DB schema/indexes, caching, SSE, security & scaling notes |
| [`AGENTS.md`](./AGENTS.md) | Engineering rules, verified API contracts, and pre-commit verification checks |
| [`CHANGELOG.md`](./CHANGELOG.md) | Chronological record of UI, backend, SEO, and deployment updates |

---

## Getting Started

### 1. Environment Setup

Copy `.env.example` to `.env.local` and customize as needed:

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DEFAULT_THEME=dark
JWT_SECRET=replace-with-a-random-local-secret

# Optional PostgreSQL (falls back to SQLite ./data/fileshare.db if unset)
# DATABASE_URL=postgresql://user:pass@host:5432/postgres?sslmode=require

# Optional Backblaze B2 Object Storage (falls back to ./uploads/ if unset)
# B2_ENDPOINT=s3.us-east-005.backblazeb2.com
# B2_KEY_ID=
# B2_APPLICATION_KEY=
# B2_BUCKET_NAME=
# B2_REGION=us-east-005
```

### 2. Development & Verification Commands

```bash
# Install dependencies (use `npm ci --ignore-scripts --include=dev` on Termux Android if native sqlite build lacks NDK)
npm install

# Run development server (automatically uses --webpack on Android)
make dev     # or: npm run dev

# Static verification (TypeScript + ESLint)
make verify  # or: npm run typecheck && npm run lint

# Clean build artifacts
make clean
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Deployment

- **Render Web Service (`render.yaml` / `deploy.sh`):** Builds Next.js production app with Turbopack (`./deploy.sh`) and runs `npm start` with health checks on `/api/health`.
- **Cloudflare Pages Edge Proxy (`scripts/build-pages.sh` / `scripts/_worker.js`):** Serves static public assets (`.well-known/security.txt`, `_headers`, icons, `llms.txt`, `humans.txt`) from `dist/` and proxies application requests to the Node origin with canonical domain headers.

---

## Troubleshooting

- **PostgreSQL connection errors (`ECONNREFUSED` or SSL failure):** Ensure `DATABASE_URL` is valid or unset it to let `src/lib/db.ts` fall back to SQLite (`./data/fileshare.db`). Managed cloud databases typically require `?sslmode=require`; SSL is automatically disabled for `localhost` / `127.0.0.1`.
- **SQLite native build fails on Termux / Android (`better-sqlite3`):** If `node-gyp` complains about a missing Android NDK, install with `npm ci --ignore-scripts --include=dev` and start the server with `make dev` (which passes `--webpack` automatically on Android).
- **`JWT_SECRET` warnings or tokens failing across restarts:** Always set a consistent, strong `JWT_SECRET` in production; in development only, an ephemeral or default fallback cannot survive server restarts cleanly if secrets differ.
- **File uploads not reaching Backblaze B2:** Confirm all four B2 variables (`B2_ENDPOINT`, `B2_KEY_ID`, `B2_APPLICATION_KEY`, `B2_BUCKET_NAME`) are set. When omitted, uploads seamlessly fall back to local `<cwd>/uploads` (or `/tmp/uploads` in serverless environments).
- **Live SSE updates not fanning out across multiple server instances:** `pageEvents` (`src/lib/events.ts`) uses a process-local `EventEmitter`. Run a single Node origin instance, or wire a shared pub/sub adapter (such as Redis) before scaling horizontally.
- **Check backend health quickly:** Visit `/api/health` (`GET`) to confirm `{ status, db, dbReady }` without touching protected workspace routes.

---

## API & Discovery Reference

Base URL: `http://localhost:3000` (local) · `https://filesp.pages.dev` (prod).

**Auth model:** Public spaces require no auth. Protected spaces require `Authorization: Bearer <JWT>` whose payload `slug` matches the route slug (obtain via `POST /api/pages/:slug/verify`). SSE and file downloads also accept `?token=` because `EventSource` and `<a download>` cannot attach custom headers.

| Method | Endpoint | Auth (if protected) | Rate Limit | Notes |
|---|---|---|---|---|
| GET | `/api/health` | — | — | `{status, timestamp, uptime, db, dbReady}` |
| GET | `/api/pages/:slug` | Bearer (optional) | general (`300/60s`) | `content` withheld (`""`) without valid token |
| DELETE | `/api/pages/:slug` | Bearer | general (`300/60s`) | Transactional metadata delete + local/B2 cleanup |
| PATCH | `/api/pages/:slug/content` | Bearer | general (`300/60s`) | `{content (<=500k chars), clientId?}` → emits `content_updated` |
| GET | `/api/pages/:slug/events` | Bearer or `?token=` | general (`300/60s`) | SSE stream (`connected`, `message`, `presence_updated`, 10s ping) |
| GET | `/api/pages/:slug/files` | Bearer | general (`300/60s`) | Index-ordered newest first, cached 10s |
| DELETE | `/api/pages/:slug/files/:fileId` | Bearer | general (`300/60s`) | Scoped delete + local/B2 cleanup → emits `files_updated` |
| POST | `/api/pages/:slug/files/upload` | Bearer header only | upload (`12/600s`) | Streaming multipart upload (<=500 MB, MIME allowlist) |
| PATCH | `/api/pages/:slug/password` | Bearer if already locked | sensitive (`30/60s`) | Set `{password}` (min 6) or clear `{password: null}` |
| POST | `/api/pages/:slug/verify` | — | verify (`5/60s`) | `{password}` → 24h slug-scoped HS256 JWT (uniform 200ms floor) |
| PATCH | `/api/pages/:slug/rename` | Bearer | general (`300/60s`) | Atomic `db.transaction()` rename + redirect row |
| POST | `/api/pages/create` | — | sensitive (`30/60s`) | `{slug, password?}` → 201 created or 200 `{exists:true}` |
| GET | `/api/pages/create?slug=` | — | general (`300/60s`) | Single-flight + cached `{available}` check |
| GET | `/api/pages/create?new=true` | — | general (`300/60s`) | Batched unused slug generator (`{slug, available:true}`) |
| GET | `/api/uploads/:storedName` | Bearer or `?token=` | general (`300/60s`) | Async local → B2 fallback with RFC 7233 `Range` support |

**SEO & Discovery Endpoints:** `/robots.txt`, `/sitemap.xml`, `/sitemap-index.xml`, `/sitemap-pages.xml`, `/sitemap-posts.xml`, `/sitemap-images.xml`, `/feed.xml`, `/llms.txt`, `/llms-full.txt`, `/.well-known/security.txt`, `/humans.txt`, `/ads.txt`.

Import `bruno/` into [Bruno](https://www.usebruno.com) (`Local` or `Production` environments) to run automated API workflows.
