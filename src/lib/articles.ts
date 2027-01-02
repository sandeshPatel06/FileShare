import { AUTHOR } from "@/lib/author";

export interface ArticleReference {
  title: string;
  publisher: string;
  url: string;
}

export interface Article {
  slug: string;
  title: string;
  seoTitle: string;
  description: string;
  date: string;
  publishedAt: string;
  updatedAt: string;
  readTime: string;
  category: "Collaboration" | "Security" | "Productivity" | "Developer Tools";
  author: string;
  authorSlug: string;
  keywords: string[];
  references: ArticleReference[];
  wordCount: number;
  content: string;
}

type ArticleSeed = Omit<Article, "author" | "authorSlug" | "wordCount">;

function countMarkdownWords(markdown: string): number {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/```[^\n]*/g, " "))
    .replace(/`([^`]+)`/g, " $1 ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#>*_|~$=-]+/g, " ");
  const matches = plain.trim().match(/\S+/g);
  return matches ? matches.length : 0;
}

const ARTICLE_SEEDS: ArticleSeed[] = [
  {
    slug: "best-practices-collaborative-note-taking",
    title: "How to Organize Shared Online Notes Across Teams Without Overwriting Each Other",
    seoTitle: "Shared Note-Taking Without Edit Collisions",
    description:
      "Practical conventions for structuring live shared Markdown notes using Server-Sent Events sync, heading partitioning, interactive task checklists, and temporary cleanup.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "6 min read",
    category: "Collaboration",
    keywords: [
      "collaborative note-taking",
      "shared online notepad",
      "live Markdown sync",
      "avoid edit collisions",
    ],
    references: [
      {
        title: "HTML Standard §9.2 Server-Sent Events",
        publisher: "WHATWG",
        url: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
      },
      {
        title: "GitHub Flavored Markdown Specification",
        publisher: "GitHub",
        url: "https://github.github.com/gfm/",
      },
      {
        title: "FileShare Source Code (usePageContent & events API)",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## Why Shared Scratchpads Break Down Without Structure

Instant shared notepads remove signup friction, which makes them useful during standups, pairing calls, and short workshops. Without a shared structure, though, concurrent editors collide on the same lines and turn temporary scratchpads into unreadable dumps.

In FileShare, workspace notes synchronize over Server-Sent Events (SSE) rather than character-by-character CRDT merging. Understanding how edits propagate makes it straightforward to avoid accidental overwrites.

---

## 1. Understand Last-Write-Wins Sync Boundaries

In FileShare's actual editor pipeline:

1. Changes typed in the browser are saved with a debounced \`PATCH /api/pages/[slug]/content\` request (up to 500,000 characters per workspace).
2. The server persists the text to SQLite, PostgreSQL, or memory fallback and broadcasts a \`content_updated\` event on \`GET /api/pages/[slug]/events\`.
3. Connected tabs apply incoming updates unless the local user typed within the past **2,500 ms** (\`lastLocalEditAt\` guard in \`usePageContent\`).

> [!IMPORTANT]
> Because persistence follows a **last-write-wins** model rather than Operational Transformation (OT) or Conflict-free Replicated Data Types (CRDTs), two people typing into the exact same paragraph simultaneously can overwrite one another once the 2.5-second window expires.

---

## 2. Partition Shared Documents by Top-Level Headings

The simplest way to eliminate overwrite conflicts is spatial separation:

- **Assign one \`##\` heading per person or topic** before anyone starts writing.
- **Keep a designated summary section at the top** edited by one facilitator during calls.
- **Append feedback below, not inline:** Use blockquotes (\`>\`) or GitHub-style callouts (\`> [!NOTE]\`) beneath someone else's section instead of rewriting their sentence while they edit.

\`\`\`markdown
## Architecture Options (Draft — Facilitator)
Summary of the database decision for this sprint.

### Frontend Checklist (Assigned Section)
- [ ] Verify split-pane keyboard shortcut on mobile
- [x] Export updated Markdown draft
\`\`\`

---

## 3. Use Interactive Task Lists and Diagrams Directly in Notes

Instead of opening separate checklist apps or pasting screenshots that go stale minutes later, keep decisions and state inside the shared Markdown note itself:

- **Task Checklists (\`- [ ]\`):** In FileShare's live preview, clicking a task checkbox updates the underlying Markdown line cleanly so anyone watching sees progress immediately.
- **Mermaid Diagrams:** Fenced \`\`\`mermaid\`\` code blocks render sequence and flow diagrams inline alongside written specs.

\`\`\`mermaid
sequenceDiagram
  participant BrowserA as Editor Tab A
  participant API as PATCH /content
  participant Broker as SSE Event Stream
  participant BrowserB as Viewer Tab B

  BrowserA->>API: Save Markdown payload
  API->>Broker: Emit content_updated
  Broker-->>BrowserB: Push update via EventSource
\`\`\`

---

## 4. Keep Notes and Supporting Files in One Link

When a meeting note references a PDF specification, screenshot, or dataset, dropping the file into the same workspace's file vault prevents teammates from hunting through old emails or chat threads. Remember that each uploaded file can be up to **500 MB** and must pass FileShare's MIME allowlist.

---

## 5. Export Durable Work Before the 30-Day Cleanup Window

Temporary workspaces are built for active sessions, not permanent documentation archives:

- **Inactive workspaces older than 30 days are pruned** by FileShare's background retention sweep (\`src/lib/retention.ts\`).
- Workspaces are **not end-to-end encrypted**, and unprotected workspace links can be opened by anyone who knows the URL slug.
- At the end of a session, export clean notes via Markdown or download the full workspace archive (\`/api/pages/[slug]/files/zip?includeNotes=1\`) into version control or permanent storage.

For more syntax tips or to start a shared session immediately, see the [Shared Online Notepad guide](/shared-online-notepad) and the [User Guide](/guide#section-5).
    `,
  },
  {
    slug: "secure-file-sharing-without-email",
    title: "Why Email Attachments Fail Over 25 MB and How Streaming File Vaults Solve It",
    seoTitle: "Share Large Files Without Email Caps",
    description:
      "Technical breakdown of SMTP attachment limits, RFC 2045 Base64 payload expansion (+33%), and how streaming multipart uploads handle up to 500 MB per file cleanly.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "6 min read",
    category: "Security",
    keywords: [
      "share large files without email",
      "email attachment size limit",
      "base64 overhead RFC 2045",
      "streaming file upload 500MB",
    ],
    references: [
      {
        title: "RFC 2045 §6.8 Base64 Content-Transfer-Encoding",
        publisher: "IETF",
        url: "https://www.rfc-editor.org/rfc/rfc2045.html",
      },
      {
        title: "RFC 9110 HTTP Semantics §14 Range Requests",
        publisher: "IETF",
        url: "https://www.rfc-editor.org/rfc/rfc9110.html",
      },
      {
        title: "Backblaze B2 S3-Compatible API Documentation",
        publisher: "Backblaze",
        url: "https://www.backblaze.com/docs/cloud-storage-s3-compatible-api",
      },
    ],
    content: `
## Why Email Fails for Larger Assets

Most email providers reject attachments larger than **20 MB to 25 MB**, and even a 15 MB binary file inflates during mail transport. Under **RFC 2045 (§6.8)**, MIME converts every 3 binary bytes (24 bits) into 4 US-ASCII characters (32 bits), increasing raw payload size by **33.33%**—and closer to **36–37%** once 76-character line-break CRLF sequences are added.

Beyond payload inflation, attaching a file to email creates copies across sender outboxes, relay spools, and every recipient device, with no practical way to delete copies or update the file after hitting Send.

---

## How Link-Based Streaming File Vaults Differ

A URL-based workspace stores one copy of the file and distributes lightweight HTTPS links to recipients. In FileShare:

\`\`\`
Email Attachment:
  20 MB ZIP -> Base64 (~26.7 MB+) -> Sent + N Recipient Mailboxes (Permanent Duplicates)

URL File Vault (FileShare):
  Up to 500 MB Binary -> Multipart Stream (busboy) -> Local Disk / Optional Backblaze B2 -> Single HTTPS Link
\`\`\`

### Actual Architecture in FileShare

1. **Streaming Multipart Ingestion:** \`POST /api/pages/[slug]/files/upload\` streams incoming bytes via \`busboy\` directly to disk rather than buffering up to 500 MB inside Node.js heap memory.
2. **Allowlist & Size Verification:** Uploads exceeding \`MAX_FILE_SIZE\` (500 MB) are terminated mid-stream, and MIME types are checked against \`ALLOWED_MIME_TYPES\` in \`src/lib/validators.ts\` before accepting the file.
3. **Optional Object Storage & Range Downloads:** Files can mirror to S3-compatible **Backblaze B2**, and \`GET /api/uploads/[filename]\` supports **RFC 9110 HTTP Range requests** (\`206 Partial Content\`) so browsers can seek media and resume downloads cleanly.

---

## Security Boundaries You Should Know

> [!WARNING]
> **FileShare is not end-to-end encrypted.** Transfers are protected in transit over HTTPS, and workspaces support an optional password lock, but the server stores and can read uploaded files and Markdown text.

Follow these practical precautions whenever sharing larger files through a temporary link:

| Risk Area | Recommended Practice |
| :--- | :--- |
| **Access control** | Enable a workspace password before uploading sensitive files, and share that passphrase in a separate channel from the URL. |
| **Hidden file metadata** | Strip GPS/EXIF metadata from photos and omit \`.env\` or \`.git\` directories before archiving code into a ZIP. |
| **Inline XSS scripts** | FileShare serves potentially executable MIME types (HTML, SVG, JS, XML) with \`Content-Disposition: attachment\` and \`Content-Security-Policy: sandbox\`. |
| **Long-term retention** | Download important assets promptly. FileShare is designed for short-term exchange and prunes inactive spaces after 30 days. |

Need to send files across devices quickly? Explore [Share Large Files up to 500 MB](/share-large-files) or [Phone-to-PC Transfer by QR Code](/phone-to-pc-transfer).
    `,
  },
  {
    slug: "markdown-guide-developers",
    title: "Complete Markdown Reference for Shared Docs: CommonMark, GFM, Math & Mermaid",
    seoTitle: "Markdown Reference: GFM, Math & Mermaid",
    description:
      "Developer guide covering CommonMark, GitHub Flavored Markdown tables and task lists, GitHub Alerts, KaTeX math formulas, syntax highlighting, and Mermaid diagrams.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "7 min read",
    category: "Developer Tools",
    keywords: [
      "Markdown guide developers",
      "GitHub Flavored Markdown syntax",
      "Mermaid diagrams Markdown",
      "KaTeX Markdown equations",
    ],
    references: [
      {
        title: "CommonMark Specification 0.31.2",
        publisher: "CommonMark",
        url: "https://spec.commonmark.org/0.31.2/",
      },
      {
        title: "GitHub Flavored Markdown (GFM) Specification",
        publisher: "GitHub",
        url: "https://github.github.com/gfm/",
      },
      {
        title: "Mermaid Diagramming Documentation",
        publisher: "Mermaid",
        url: "https://mermaid.js.org/",
      },
      {
        title: "KaTeX Supported TeX Functions",
        publisher: "KaTeX",
        url: "https://katex.org/docs/supported.html",
      },
    ],
    content: `
## Why Plain-Text Markdown Scales Better Than Proprietary Rich Text

CommonMark (0.31.2) standardized Markdown's core parsing rules, and **GitHub Flavored Markdown (GFM)** added tables, task lists, strikethrough, and autolinks on top of it. Because the source stays plain text, documentation can move cleanly between terminal viewers, Git repositories, and browser workspaces without binary format lock-in.

Below is the exact syntax supported in FileShare's live Markdown pipeline (\`MarkdownRenderer.tsx\`), covering standard formatting through diagrams and math.

---

## 1. Headings, Checklists, and Links

Use one \`#\` through \`######\` with a leading space for headings. Inside GFM task lists, clicking checkboxes in FileShare's preview toggles \`- [ ]\` and \`- [x]\` directly in the workspace text:

\`\`\`markdown
## Verification Checklist
- [x] Validate JWT with \`jose\`
- [ ] Run TypeScript check (\`tsc --noEmit\`)
  - [ ] Confirm zero ESLint errors
\`\`\`

FileShare also turns \`[[workspace-slug]]\` into internal links to other workspaces, normalizing capitalization and spaces into valid lowercase hyphenated slugs.

---

## 2. Tables with Column Alignment & Inline Formatting

Control column alignment using colons inside the separator row:

| Format | Alignment | Notes |
| :--- | :---: | ---: |
| Bold & Italic | Center | \`***emphasis***\` |
| Highlights | Center | \`==highlighted==\` or \`<mark>\` |
| Strikethrough | Center | \`~~deprecated~~\` |

\`rehype-sanitize\` keeps table alignment attributes (\`align\`) and \`<mark>\` tags intact while stripping unsafe scripts and event handlers.

---

## 3. Fenced Code Blocks (Including \`c++\`, \`typescript\`, \`bash\`)

FileShare uses \`rehype-highlight\` with support for multi-character language tags such as \`typescript\`, \`c++\`, \`bash\`, and \`json\`. Always pair FileShare API examples with the real \`jose\` library used in \`src/lib/jwt.ts\`:

\`\`\`typescript
import { jwtVerify } from "jose";

export async function verifyWorkspaceSession(token: string, expectedSlug: string) {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET!);
  const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
  return payload.slug === expectedSlug;
}
\`\`\`

---

## 4. Callout Alerts, Collapsible Logs, and Footnotes

Use GitHub-style Alerts inside blockquotes for warnings and key decisions:

\`\`\`markdown
> [!NOTE]
> Use \`Cmd/Ctrl + Shift + F\` in FileShare to run local deterministic Markdown formatting without altering fenced code blocks.

> [!WARNING]
> Workspaces are not end-to-end encrypted; avoid storing unredacted secrets.
\`\`\`

You can also collapse long terminal traces with HTML \`<details>\` and \`<summary>\` tags, or add footnotes with \`[^1]\` markers.

---

## 5. Technical Equations with KaTeX Math

Inline math uses single dollar signs (\`$O(n \\log n)$\`), while display equations use \`$$ ... $$\` delimiters rendered by \`remark-math\` and \`rehype-katex\` with \`trust: false\`:

$$
E = \\log_2(60 \\times 156 \\times 155) \\approx 20.47 \\text{ bits}
$$

---

## 6. Architecture Diagrams with Mermaid

Fenced \`\`\`mermaid\`\` blocks render client-side SVG diagrams in strict security mode and adapt automatically between dark and light themes:

\`\`\`mermaid
flowchart LR
  Markdown["Plain-Text Markdown"] --> Remark["remark-gfm + remark-math"]
  Remark --> Rehype["rehype-raw + rehype-sanitize"]
  Rehype --> UI["KaTeX + Highlight.js + Mermaid"]
\`\`\`

Try every syntax block interactively in the [Online Markdown Editor](/markdown-editor-online).
    `,
  },
  {
    slug: "privacy-first-file-sharing-2026",
    title: "Link-Based File Sharing vs. Cloud Accounts: Threat Models & Honest Boundaries",
    seoTitle: "Link-Based Sharing: Privacy & Threat Models",
    description:
      "Clear comparison of account-free URL workspaces and account-based drives: bearer-link exposure, bcrypt cost 12 password locks, sessionStorage JWTs, and non-E2E limits.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "6 min read",
    category: "Security",
    keywords: [
      "privacy file sharing without account",
      "bcrypt password hash OWASP",
      "JWT security RFC 8725",
      "bearer URL security risks",
    ],
    references: [
      {
        title: "Password Storage Cheat Sheet",
        publisher: "OWASP Foundation",
        url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html",
      },
      {
        title: "RFC 8725: JSON Web Token Best Current Practices",
        publisher: "IETF",
        url: "https://www.rfc-editor.org/rfc/rfc8725.html",
      },
      {
        title: "panva/jose — JWS/JWT Library for JavaScript Runtimes",
        publisher: "GitHub",
        url: "https://github.com/panva/jose",
      },
    ],
    content: `
## Two Different Privacy Risks

Most people equate privacy with requiring a login. In practice, traditional account-centric drives and account-free link workspaces solve completely different problems and introduce different risks:

- **Account-centric drives** verify user identity via email or SSO, retain long-term file histories, and tie every upload to a persistent user account.
- **No-signup URL workspaces** avoid collecting email addresses or personal profiles entirely, trading identity tracking for a **bearer-link access model**.

Understanding that trade-off prevents misusing an instant scratchpad for data that requires strict zero-knowledge guarantees.

---

## How Password Locking Works in FileShare

Because any unprotected workspace slug is accessible to whoever holds the link, FileShare includes optional per-workspace password locks built on documented standards:

\`\`\`
1. Lock Workspace (PATCH /api/pages/[slug]/password)
   -> Password >= 6 chars hashed with bcryptjs (12 rounds)
   -> tokenVersion incremented atomically to revoke older sessions

2. Verify Password (POST /api/pages/[slug]/verify)
   -> Rate limit: 5 requests / 60s per IP
   -> 200ms uniform response floor to prevent timing side-channels
   -> Issues HS256 JWT via \`jose\` (24h exp, scoped to { slug, tv })

3. Client Session Handling
   -> Stored in browser sessionStorage (cleared automatically on tab close)
\`\`\`

### Why Cryptographic Choices Matter Here

- **Cost Factor 12 (\`bcryptjs\`):** Exceeds OWASP's baseline minimum bcrypt work factor recommendation of 10, slowing offline brute-force attempts if password hashes are ever exposed.
- **Algorithm Pinning (RFC 8725):** \`src/lib/jwt.ts\` pins verification strictly to \`HS256\` and checks both \`slug\` and \`tv\` (token version) so changing or removing a password invalidates existing tokens immediately.
- **Search Engine Isolation:** Workspaces (\`/s/*\`) send \`X-Robots-Tag: noindex, nofollow, noarchive\` headers and are disallowed in \`robots.txt\` and all sitemaps.

---

## Honest Limitations to Keep in Mind

> [!CAUTION]
> **What FileShare does NOT provide:** End-to-end (zero-knowledge) encryption. Because the server must read password flags, store notes, stream uploaded assets, and sync updates across tabs, server operators and hosting infrastructure can technically inspect unencrypted workspace contents.

For practical privacy hygiene:

1. **Choose random multi-word slugs** rather than guessable dictionary words like \`notes\` or \`test\`.
2. **Lock sensitive spaces first** before pasting text or uploading files, and pass the password out-of-band.
3. **Never upload highly regulated secrets** (production keys, unencrypted PII dumps, medical/financial records) to any platform that is not end-to-end encrypted.
4. **Delete finished workspaces** explicitly when transfers finish rather than waiting for the 30-day inactive cleanup sweep.

Read our full [Privacy Policy](/privacy) or review the [HackMD Alternative comparison](/hackmd-alternative).
    `,
  },
  {
    slug: "organize-temporary-workspaces",
    title: "Setting Up Fast Temporary Workspaces for Sprints, Workshops, and Triage",
    seoTitle: "Temporary Workspaces for Sprints & Workshops",
    description:
      "A clean, realistic workflow for running short hackathons, classroom sessions, and technical triage using instant workspaces, slash commands, local formatting, and ZIP exports.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "5 min read",
    category: "Productivity",
    keywords: [
      "temporary workspace hackathon",
      "workshop file sharing link",
      "sprint war room notepad",
      "workspace zip export",
    ],
    references: [
      {
        title: "Writing on GitHub: Basic Formatting Syntax",
        publisher: "GitHub Docs",
        url: "https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax",
      },
      {
        title: "FileShare Source Code (TextEditor & ZIP Export)",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## Keep Setup Lighter Than the Task Itself

Short events—a two-hour workshop, a weekend build sprint, or an incident debugging call—rarely need permanent wiki permissions or workspace billing. Opening a single shared URL lets attendees focus on the task rather than account onboarding.

---

## Step 1: Start With a Clear Template or Custom Slug

From FileShare's [Projects Hub](/projects), you can start from pre-structured workspace templates (meeting notes, sprint task boards, or clean scratchpads) or open a custom slug directly at \`/s/your-topic\`.

For classrooms and live events:
- **Open the QR code dialog** inside the workspace header so attendees can scan into the exact URL from a phone camera without mistyping characters.
- **Set a quick passphrase** if workshop files or handouts should stay limited to participants in the room.

---

## Step 2: Compose Fast Using Slash Commands and Clean Formatting

Instead of stopping to hunt through nested menus while leading a session, type \`/\` inside FileShare's editor to insert structural blocks quickly:

- \`Heading 1–3\` sections to separate agenda items and contributor lanes
- \`To-do list\` items (\`- [ ]\`) for live status tracking
- \`Callout Note\` (\`> [!NOTE]\`) for decisions or prerequisites
- \`Table\` and \`Code block\` blocks for commands and structured specs

When multiple contributors finish adding bullet points at uneven indentation, press **\`Cmd/Ctrl + Shift + F\`** (or click the **Cleanup** button) to normalize headings, list markers, and spacing locally in the browser without touching code blocks.

---

## Step 3: Collect Assets Alongside Notes

Drop slide decks, starter archives, screenshots, or log files (up to **500 MB per file**) directly into the file drawer beside the notes. Everyone with the workspace link sees both the written instructions and the supporting assets on one screen.

---

## Step 4: Export Everything Before Closing the Room

Because temporary workspaces are pruned automatically after **30 days of inactivity**, always save durable outputs when a sprint or workshop wraps up:

- Download an individual file or export the entire workspace at once as a single ZIP bundle containing both notes and uploaded files (\`/api/pages/[slug]/files/zip?includeNotes=1\`).
- Export raw \`.md\` or printable HTML directly from the editor toolbar and commit lasting notes to your project repository.

See the [Workshops & Classrooms workflow guide](/for-workshops) for attendee onboarding tips.
    `,
  },
  {
    slug: "collaborative-tools-comparison",
    title: "Disposable Workspaces vs. Notion & Confluence: Choosing by Document Lifespan",
    seoTitle: "Disposable Workspaces vs. Notion & Confluence",
    description:
      "Honest architectural trade-offs between instant URL scratchpads, relational workspace tools, and enterprise wikis so teams pick tools matching document lifespan.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "6 min read",
    category: "Collaboration",
    keywords: [
      "disposable workspace vs Notion",
      "Notion vs Confluence vs scratchpad",
      "temporary collaboration tools comparison",
      "zero registration notepad comparison",
    ],
    references: [
      {
        title: "CommonMark 0.31.2 Plain-Text Portability",
        publisher: "CommonMark",
        url: "https://spec.commonmark.org/0.31.2/",
      },
      {
        title: "FileShare Architecture Documentation",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## Match the Tool to How Long the Document Needs to Live

A recurring mistake in software teams is forcing short-lived scratchpads into heavy wiki suites, or leaving long-term operational specs inside temporary chat threads. Different tools optimize for completely different document lifespans.

---

## Comparing Three Collaboration Categories

| Capability | Enterprise Wikis (Confluence) | Relational Docs (Notion) | Instant Scratchpads (FileShare) |
| :--- | :--- | :--- | :--- |
| **Signup Required** | Corporate SSO / Account | User Account | **None** |
| **Document Format** | Proprietary Storage Format | Block Tree Storage | **Plain-Text Markdown + Mermaid** |
| **Revision History** | Multi-year audit diffs | Page version history | **Current state only (export to save)** |
| **Access Permissions** | Granular RBAC / groups | Workspace & page roles | **URL slug + optional password** |
| **Concurrent Editing** | Collaborative editor | Block/CRDT sync | **SSE push + last-write-wins** |
| **Bundled File Sharing** | Attachments within pages | Plan-dependent caps | **Built-in 500 MB per-file vault + ZIP export** |
| **Intended Lifespan** | Permanent compliance / manuals | Long-term team hubs | **Temporary sessions (pruned after 30d idle)** |

---

## Where Enterprise Suites and Relational Docs Win

Choose Confluence, Notion, or Git-backed static docs whenever you need:

- Named author attribution and audit logs per paragraph
- Full multi-revision rollback history
- Role-based permissions controlling view vs. comment vs. edit rights across hundreds of employees
- Structured databases, cross-page backlinks, and guaranteed multi-year retention

---

## Where Instant URL Workspaces Win

Choose an instant workspace like FileShare when **onboarding delay is the main bottleneck**:

- External guests, students, or interview candidates who should not create a new account just to read a note or download a 200 MB file
- Quick cross-device handoffs via QR code between a phone and a workstation
- Live debugging scratchpads, daily triage notes, or draft READMEs that will later be exported cleanly as plain \`.md\`

---

## Practical Decision Rule

1. **Permanent runbooks or company policies:** Write directly in Git or your team's permanent wiki.
2. **Temporary scratchpads, workshops, or one-off file handoffs:** Open a FileShare link, keep notes and assets in one place, and export finished outputs when the session ends.

Explore the [Lightweight HackMD Alternative](/hackmd-alternative) overview for additional trade-offs.
    `,
  },
  {
    slug: "streaming-zip-archives-and-large-uploads-nodejs",
    title: "Streaming 500 MB Uploads and PKZIP Archives Without Server Memory Bloat in Node.js",
    seoTitle: "Stream 500 MB Uploads & PKZIP in Node.js",
    description:
      "How FileShare processes 500 MB multipart uploads with busboy and generates dynamic multi-file ZIP downloads using PKZIP STORE mode, CRC-32, and Data Descriptors over Web ReadableStream.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "7 min read",
    category: "Developer Tools",
    keywords: [
      "streaming ZIP Node.js ReadableStream",
      "busboy large file upload Next.js",
      "PKZIP data descriptor CRC-32",
      "stream multipart upload without buffering",
    ],
    references: [
      {
        title: "PKZIP / ZIP File Format Family Specification Record (APPNOTE 6.3.3)",
        publisher: "Library of Congress Digital Formats",
        url: "https://www.loc.gov/preservation/digital/formats/fdd/fdd000354.shtml",
      },
      {
        title: "ReadableStream Web API",
        publisher: "MDN Web Docs",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/ReadableStream",
      },
      {
        title: "Node.js Stream API Documentation",
        publisher: "Node.js Foundation",
        url: "https://nodejs.org/api/stream.html",
      },
      {
        title: "mscdex/busboy — Streaming Multipart Parser",
        publisher: "GitHub",
        url: "https://github.com/mscdex/busboy",
      },
    ],
    content: `
## The Problem With Buffering Large Files in Serverless and Container Runtimes

A naive file upload or ZIP download handler collects incoming chunks into a \`Buffer\` in memory before writing to storage or returning the HTTP response. On small containers (512 MB–1 GB RAM), two concurrent users uploading or exporting 400 MB files will quickly exhaust heap memory and crash the process.

FileShare avoids buffering large payloads in RAM on **both** the upload path (\`POST /api/pages/[slug]/files/upload\`) and the multi-file export path (\`GET /api/pages/[slug]/files/zip\`).

---

## 1. Upload Pipeline: Streaming Multipart Parsing With \`busboy\`

Instead of calling \`await req.formData()\`—which reads entire files into memory—FileShare converts the Web \`req.body\` stream into a Node stream (\`Readable.fromWeb\`) and pipes it straight into \`busboy\`:

1. **Pre-Flight Cap:** Requests advertising \`Content-Length\` above \`500 MB + 1 MB\` return \`413\` immediately.
2. **Early Header & MIME Validation:** As \`busboy\` emits the \`file\` event, the route checks \`ALLOWED_MIME_TYPES\`. Rejected types drain the stream and abort immediately without persisting to disk.
3. **Byte-Limited Disk Streaming:** Accepted streams pipe directly to \`fs.createWriteStream\`. When \`busboy\`'s \`limit\` event fires at 500 MB, the route unpipes, deletes the partial file asynchronously, and responds with HTTP \`413\`.
4. **Optional Remote Mirroring:** After disk write completion, assets can stream to **Backblaze B2**, while \`src/proxy.ts\` excludes upload paths so Next.js's proxy layer never buffers the request body.

---

## 2. Export Pipeline: Dynamic PKZIP \`STORE\` Streaming Without Known File Sizes

When a client clicks **Download All (.zip)**, FileShare does not assemble an archive in memory or create a second copy on disk. Instead, \`src/app/api/pages/[slug]/files/zip/route.ts\` writes standard PKZIP headers chunk-by-chunk straight into a Web \`ReadableStream\`:

\`\`\`
[Local File Header #1 (bit 3 = 1, CRC/size = 0)]
[Raw File #1 Bytes streamed 64KB at a time -> progressive CRC-32]
[Data Descriptor: 0x08074b50 + CRC-32 + Compressed + Uncompressed Size]
   ... repeat for each file + optional NOTES.md ...
[Central Directory Records]
[End of Central Directory (0x06054b50)]
\`\`\`

### Why Bit 3 Data Descriptors Matter

Standard ZIP writers normally write CRC-32 checksums and file sizes inside the **Local File Header** before file bytes start. When streaming from object storage or calculating checksums on the fly, those values are unknown up front.

Setting **Bit 3** (\`0x0008\`, combined with \`0x0800\` for UTF-8 filenames -> flag \`0x0808\`) tells every compliant unzipper—as documented in PKWARE's ZIP APPNOTE specification—to read CRC-32 and byte counts from the **16-byte Data Descriptor** (\`0x08074b50\`) immediately following the entry's data stream.

Using uncompressed **\`STORE\` (method \`0\`)** avoids burning server CPU re-compressing already-compressed formats (PNG, MP4, PDF, ZIP), keeps throughput network-bound, and uses near-constant memory regardless of archive size.

---

## Trade-Offs and Limitations

- **Single-file ceiling remains 500 MB** to protect disk headroom and runtime duration limits (\`maxDuration = 300\`).
- **Central Directory buffering:** While file bytes stream continuously without buffering, metadata pointers (\`CentralDirRecord\`) stay in memory until the final trailer—lightweight for normal workspaces, though designed for tens of files rather than hundreds of thousands.
    `,
  },
  {
    slug: "temporary-links-security-guide",
    title: "Pre-Share Checklist: Sanitizing Files, Metadata, and Temporary URLs Before Sending",
    seoTitle: "Pre-Share Hygiene for Temporary File Links",
    description:
      "Practical pre-upload security checklist: stripping EXIF metadata from images, keeping .git and .env files out of archives, QR device handoff checks, and deleting workspaces cleanly.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "5 min read",
    category: "Security",
    keywords: [
      "sanitize files before sharing",
      "strip EXIF metadata temporary link",
      "safe ZIP archive checklist",
      "QR code file handoff safety",
    ],
    references: [
      {
        title: "CIPA DC-008 Exif Specification (Image Metadata Background)",
        publisher: "Library of Congress Digital Formats",
        url: "https://www.loc.gov/preservation/digital/formats/fdd/fdd000146.shtml",
      },
      {
        title: "Password Storage Cheat Sheet",
        publisher: "OWASP Foundation",
        url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html",
      },
    ],
    content: `
## Fast File Drops Still Need Clean Payload Hygiene

When sending a folder or screenshot quickly over a URL workspace, most leaks happen inside the file itself before you even press Upload. Photos carry embedded camera GPS coordinates, and zipped project directories accidentally bundle \`.env\` secrets or full \`.git\` histories.

Run through this short check before sharing any temporary link.

---

## 1. Strip Hidden Metadata From Photos and Source Archives

- **Images (JPEG, HEIC, PNG):** Phone photos often store GPS latitude/longitude, timestamps, and camera serial info inside EXIF metadata headers. Strip EXIF metadata before uploading screenshots or photos taken at private locations.
- **Project ZIP Archives:** Always exclude \`.env\`, local database files, and \`.git/\` history unless intended:

\`\`\`bash
zip -r share-bundle.zip ./src -x "*.git*" "*.env*" "*node_modules*"
\`\`\`

---

## 2. Avoid Guessable Names and Lock First

- **Never reuse common words** such as \`/s/notes\`, \`/s/test\`, or \`/s/backup\` for anything sensitive; anyone guessing or mistyping the URL lands on the same space.
- **Set the password lock before adding files** so no unauthenticated window exists between upload and locking (\`PATCH /api/pages/[slug]/password\`).
- **Send the password separately** from the link itself (for example, link in email, passphrase over chat).

---

## 3. Keep QR Code Transfers Physically Scoped

FileShare's built-in QR code modal renders locally in the browser without sending workspace URLs to third-party QR image APIs. When displaying a workspace QR code on a projector or desk monitor:

- Verify onlookers cannot photograph the QR code if the workspace is unlocked.
- Remember FileShare is **not end-to-end encrypted**, and closing the workspace drawer does not delete server files unless you click delete or wait for the 30-day idle cleanup.

For a deeper breakdown of how FileShare isolates session tokens, read [Link-Based Sharing: Privacy & Threat Models](/resources/privacy-first-file-sharing-2026).
    `,
  },
  {
    slug: "productivity-workflows-shared-docs",
    title: "5 Everyday Browser Workflows Using QR Handoffs, Live Notes, and Bundled Uploads",
    seoTitle: "5 Everyday Shared Workspace Workflows",
    description:
      "Concrete ways to move files from phone to PC, run pair programming scratchpads, share classroom packs, and organize async checklists under one temporary link.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "5 min read",
    category: "Productivity",
    keywords: [
      "phone to PC QR code workflow",
      "pair programming scratchpad online",
      "classroom file distribution link",
      "shared notepad everyday workflows",
    ],
    references: [
      {
        title: "FileShare User Guide",
        publisher: "FileShare Documentation",
        url: "https://filesp.pages.dev/guide",
      },
      {
        title: "FileShare Source Code (QRCodeModal & FilePanel)",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## One Link for Both Context and Binary Files

Keeping a working note beside its related files solves everyday handoffs that otherwise bounce between messaging apps, self-sent emails, and USB cables. Here are five workflows suited to a temporary browser workspace.

---

## 1. Asynchronous Phone-to-PC File Handoff

Unlike direct peer-to-peer tools where both screens must stay open simultaneously, uploading photos, PDFs, or builds to a FileShare workspace lets your phone finish sending now and your laptop retrieve them later:

1. Open a fresh three-word workspace URL on mobile.
2. Upload the photo, log bundle, or PDF (up to 500 MB per file).
3. Scan the workspace QR code on your computer—or type the memorable three-word slug—and download directly.

---

## 2. Remote Pair Programming Scratchpad

During a screen-share or debugging call, chat boxes mangle multiline code and curl commands. Keep one tab open for shared commands, test payloads, and trace excerpts using syntax-highlighted code blocks while sharing sample response JSON payloads in the file panel.

---

## 3. Classroom or Live Workshop Material Drop

Put session instructions, starter links, and reference slides together at a clean custom slug (for example, \`/s/workshop-notes-01\`) and put its QR code on your opening slide. Attendees download materials directly in their browser without onboarding delays.

---

## 4. Incident Timeline and Checklists

During an outage or release deploy, list exact steps as interactive task checkboxes (\`- [ ]\`) alongside timestamped status updates in Markdown. Because edits push over SSE, teammates checking the status link see checked steps in real time without asking in chat.

---

## 5. Clean Export When Work Wraps Up

When a temporary workflow ends, copy lasting notes into Git, download any kept files (or the whole bundle as a ZIP), and clear sensitive workspaces rather than leaving active artifacts behind before the 30-day inactive cleanup window.

See the [Phone-to-PC Transfer guide](/phone-to-pc-transfer) or [Workshops workflow page](/for-workshops) for dedicated walkthroughs.
    `,
  },
  {
    slug: "sse-vs-websockets-realtime-sync-architecture",
    title: "Server-Sent Events (SSE) vs. WebSockets for Real-Time Document Sync",
    seoTitle: "SSE vs. WebSockets for Real-Time Sync",
    description:
      "Architectural comparison of Server-Sent Events and WebSockets grounded in the WHATWG standard and FileShare's SSE event bus, client multiplexing, and proxy configuration.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "6 min read",
    category: "Developer Tools",
    keywords: [
      "Server-Sent Events vs WebSockets",
      "Next.js SSE EventSource architecture",
      "X-Accel-Buffering no SSE",
      "real-time workspace sync architecture",
    ],
    references: [
      {
        title: "HTML Standard §9.2 Server-Sent Events",
        publisher: "WHATWG",
        url: "https://html.spec.whatwg.org/multipage/server-sent-events.html",
      },
      {
        title: "EventSource Interface",
        publisher: "MDN Web Docs",
        url: "https://developer.mozilla.org/en-US/docs/Web/API/EventSource",
      },
      {
        title: "FileShare Architecture Documentation",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## Why FileShare Chose SSE + HTTP PATCH Over WebSockets

When building live shared workspaces in Next.js App Router, engineers commonly default to WebSockets. Yet for workflows where writes happen through authenticated REST endpoints and updates only need to fan out from server to browsers, **Server-Sent Events (SSE)** provide a simpler fit over standard HTTP.

---

## Protocol Comparison in Practice

| Dimension | Server-Sent Events (\`EventSource\`) | WebSockets (\`ws\`) |
| :--- | :--- | :--- |
| **Direction** | Server-to-Client push (writes via \`PATCH\`) | Full-duplex bi-directional frames |
| **Transport** | Standard HTTP/1.1 & HTTP/2 (\`text/event-stream\`) | Separate \`Upgrade: websocket\` handshake |
| **Auto-Reconnect** | Built into browser \`EventSource\` | Must be implemented manually |
| **Proxy & Auth Fit** | Works natively with HTTP middleware & headers | Requires custom WebSocket upgrade server |
| **Binary Frames** | UTF-8 text only (files use multipart HTTP) | Supports binary + text |

---

## How FileShare Implements SSE Reliability

Three implementation details in FileShare's codebase resolve common SSE pitfalls:

### 1. Proxy Buffering & Heartbeats (\`/api/pages/[slug]/events\`)
Reverse proxies often buffer small HTTP chunks until a buffer threshold fills, stalling real-time delivery. FileShare explicitly returns:

\`\`\`http
Content-Type: text/event-stream; charset=utf-8
Cache-Control: no-cache, no-store, must-revalidate
X-Accel-Buffering: no
Content-Encoding: none
\`\`\`

A comment heartbeat (\`: ping\\n\\n\`) every **10 seconds** prevents idle proxies and load balancers from closing the stream, while emitting live \`presence_updated\` listener counts on subscribe and abort.

### 2. Single-\`EventSource\` Multiplexing Per Tab
HTTP/1.1 browsers typically limit domains to around 6 concurrent HTTP connections. Opening separate streams for notes, file lists, and presence would quickly exhaust that budget across two open tabs. \`src/lib/pageEventsClient.ts\` maintains **one \`EventSource\` per workspace tab** and fans out \`content_updated\`, \`files_updated\`, and \`presence_updated\` events locally to subscribed React hooks.

### 3. Local-Edit Guard + Fallback Polling
In \`usePageContent.ts\`, remote \`content_updated\` pushes are ignored while the active user has typed within **2,500 ms**, avoiding cursor jumps during debounced saves, with a **12-second fallback poll** if an \`EventSource\` disconnects cleanly.

---

## Known Scaling Limit of Process-Local EventEmitter

> [!NOTE]
> **Single-Instance Constraint:** FileShare's \`pageEvents\` broker (\`src/lib/events.ts\`) is a process-local Node \`EventEmitter\`. If you run multiple horizontally scaled Node containers behind a load balancer without adding an external broker such as Redis Pub/Sub, a user connected to Instance B will not receive instant SSE broadcasts from a write handled by Instance A until fallback polling catches up.
    `,
  },
  {
    slug: "human-readable-workspace-slugs-collision-prevention",
    title: "Designing Memorable Three-Word URL Slugs Without Database Bottlenecks",
    seoTitle: "Memorable Three-Word URL Slugs Architecture",
    description:
      "How FileShare generates readable adjective-noun-noun workspace URLs (~1.45M combinations), coalesces availability checks via TTL-LRU caches, and batches SQL collision lookups.",
    date: "January 2, 2027",
    publishedAt: "2027-01-02T00:00:00.000Z",
    updatedAt: "2027-01-02T00:00:00.000Z",
    readTime: "5 min read",
    category: "Developer Tools",
    keywords: [
      "three word slug generator",
      "human readable URL slugs",
      "database slug collision batching",
      "TTL LRU cache deduplication",
    ],
    references: [
      {
        title: "FileShare Slug Generator (src/lib/slugGenerator.ts)",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
      {
        title: "FileShare Workspace Service (src/lib/workspaceService.ts)",
        publisher: "GitHub — sandeshPatel06/FileShare",
        url: "https://github.com/sandeshPatel06/FileShare",
      },
    ],
    content: `
## Why Raw Random Strings Hurt Cross-Device Usability

Random base62 tokens or UUIDs (\`/s/9f3k-b82p-x1m\`) work well when copy-pasted, but they fail the moment someone reads a link aloud in a classroom or types it manually across a phone and laptop. Conversely, naive loops that query the database one candidate slug at a time create unnecessary database round-trips under traffic spikes.

---

## 1. Vocabulary Design in \`src/lib/slugGenerator.ts\`

FileShare generates three-word lowercase slugs formatted as \`adjective-noun-noun\` (for example, \`sunny-maple-brook\`) using:

- **60 everyday adjectives**
- **156 short, familiar nouns** (selecting a distinct second noun so \`nounB !== nounA\`)

$$
60 \\times 156 \\times 155 = 1,450,800 \\text{ unique combinations}
$$

Every generated slug automatically satisfies the Zod \`slugSchema\` constraint in \`src/lib/validators.ts\` (**3–48 characters**, matching \`^[a-z0-9]+(-[a-z0-9]+)*$\`) with zero punctuation ambiguity.

> [!IMPORTANT]
> **Security Distinction:** Readable three-word slugs (~20.5 bits of entropy) optimize for memorability and verbal sharing, not cryptographic secrecy. Workspaces containing sensitive notes should always use the **bcrypt password lock**.

---

## 2. Batched Collision Checks & Short-Lived Reservations

Instead of running sequential \`SELECT\` queries per random guess, \`generateAvailableSlug()\` in \`src/lib/workspaceService.ts\`:

1. Picks **8 candidate slugs** per batch in memory, skipping entries already present in \`slugExists\` or \`reservedSlugs\` \`TtlLruCache\` instances.
2. Executes **one batched SQL query**:
   \`SELECT slug FROM pages WHERE slug IN (?, ?, ?, ?, ?, ?, ?, ?)\`.
3. Marks taken candidates in \`slugExists\` (15-second TTL), claims the first unused slug in \`reservedSlugs\` (10-second TTL) so concurrent \`GET /api/pages/create?new=true\` requests do not hand two users the same suggestion, and falls back to adding a 4-digit numeric suffix only if three batch rounds collide.

---

## 3. Single-Flight Request Coalescing on Live Availability Checks

When users type a custom slug into the homepage input, \`checkSlugAvailability(slug)\` wraps database lookups in \`getCachedOrFetch()\` + \`dedupeInFlight()\`. Identical concurrent requests share a single in-flight query, while the database \`PRIMARY KEY\` constraint on \`pages.slug\` always remains the final authority during workspace creation and atomic renames (\`PATCH /api/pages/[slug]/rename\`).
    `,
  },
];

export const ARTICLES: Article[] = ARTICLE_SEEDS.map((seed) => ({
  ...seed,
  author: AUTHOR.name,
  authorSlug: AUTHOR.slug,
  wordCount: countMarkdownWords(seed.content),
}));

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

export function getAllArticles(): Article[] {
  return ARTICLES;
}

export function getArticlesByAuthor(authorSlug: string): Article[] {
  return ARTICLES.filter((a) => a.authorSlug === authorSlug);
}
