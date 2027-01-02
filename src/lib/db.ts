import path from "path";
import fs from "fs";
import { getRuntimeDataRoot, getUploadsDir } from "@/lib/storage";

const baseDir = getRuntimeDataRoot();
const uploadsDir = getUploadsDir();
if (!fs.existsSync(uploadsDir)) {
  try {
    fs.mkdirSync(uploadsDir, { recursive: true });
  } catch (err) {
    console.error("Failed to create uploadsDir at", uploadsDir, err);
  }
}

export type DbBackend = "pg" | "sqlite" | "memory";

interface PgQueryResult {
  rows: Record<string, unknown>[];
  rowCount: number | null;
}

interface PgPoolClient {
  query: (sql: string, params?: unknown[]) => Promise<PgQueryResult>;
  connect?: () => Promise<PgPoolClient & { release: () => void }>;
  on?: (event: string, listener: (err: Error) => void) => void;
}

interface SqlitePrepared {
  get: (...params: unknown[]) => unknown;
  run: (...params: unknown[]) => { changes: number };
  all: (...params: unknown[]) => unknown[];
}

interface SqliteDbClient {
  pragma: (sql: string) => void;
  exec: (sql: string) => void;
  prepare: (sql: string) => SqlitePrepared;
}

export interface DbExecutor {
  prepare: (sql: string) => {
    get: (...params: unknown[]) => Promise<unknown>;
    run: (...params: unknown[]) => Promise<{ changes: number }>;
    all: (...params: unknown[]) => Promise<unknown[]>;
  };
}

let pgPool: PgPoolClient | null = null;
let pgReadyPromise: Promise<void> | null = null;
let sqliteDb: SqliteDbClient | null = null;
let sqliteTxChain: Promise<unknown> = Promise.resolve();

const globalForDb = globalThis as unknown as {
  __fileshareMemoryStore?: {
    pages: Map<string, Record<string, unknown>>;
    files: Map<string, Record<string, unknown>>;
    redirects: Map<string, Record<string, unknown>>;
  };
};

const memoryStore =
  globalForDb.__fileshareMemoryStore ??
  (globalForDb.__fileshareMemoryStore = {
    pages: new Map<string, Record<string, unknown>>(),
    files: new Map<string, Record<string, unknown>>(),
    redirects: new Map<string, Record<string, unknown>>(),
  });

const hasPg = Boolean(process.env.DATABASE_URL);

if (hasPg) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pool, types } = require("pg");
    // Force TIMESTAMP WITHOUT TIME ZONE (OID 1114) to parse as UTC.
    types?.setTypeParser?.(1114, (str: string) => {
      if (!str) return null;
      const iso = str.includes("T") ? (str.endsWith("Z") ? str : `${str}Z`) : `${str.replace(" ", "T")}Z`;
      return new Date(iso);
    });
    let connectionString = process.env.DATABASE_URL || "";
    if (connectionString.includes("sslmode=") && !connectionString.includes("uselibpqcompat")) {
      const sep = connectionString.includes("?") ? "&" : "?";
      connectionString = `${connectionString}${sep}uselibpqcompat=true`;
    }
    const isLocal = connectionString.includes("localhost") || connectionString.includes("127.0.0.1");
    pgPool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });

    pgPool?.on?.("error", (err: Error) => {
      console.warn("PostgreSQL pool background error caught:", err.message);
    });

    // Awaitable schema + index initialization to avoid cold-start query races.
    pgReadyPromise = (async () => {
      if (!pgPool) return;
      try {
        await pgPool.query(`
          CREATE TABLE IF NOT EXISTS pages (
            slug VARCHAR(255) PRIMARY KEY,
            content TEXT DEFAULT '',
            "isProtected" INTEGER DEFAULT 0,
            "passwordHash" TEXT DEFAULT NULL,
            "tokenVersion" INTEGER DEFAULT 1,
            "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `);
        await pgPool.query(`ALTER TABLE pages ADD COLUMN IF NOT EXISTS "isProtected" INTEGER DEFAULT 0;`);
        await pgPool.query(`ALTER TABLE pages ADD COLUMN IF NOT EXISTS "passwordHash" TEXT DEFAULT NULL;`);
        await pgPool.query(`ALTER TABLE pages ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER DEFAULT 1;`);
        await pgPool.query(`ALTER TABLE pages ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`);
        await pgPool.query(`ALTER TABLE pages ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`);

        await pgPool.query(`
          CREATE TABLE IF NOT EXISTS files (
            "fileId" VARCHAR(255) PRIMARY KEY,
            slug VARCHAR(255) NOT NULL,
            "originalName" TEXT NOT NULL,
            "storedName" TEXT NOT NULL,
            mimetype TEXT NOT NULL,
            size BIGINT NOT NULL,
            "downloadURL" TEXT NOT NULL,
            "uploadedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (slug) REFERENCES pages(slug) ON DELETE CASCADE ON UPDATE CASCADE
          );
        `);
        await pgPool.query(`ALTER TABLE files ADD COLUMN IF NOT EXISTS "originalName" TEXT;`);
        await pgPool.query(`ALTER TABLE files ADD COLUMN IF NOT EXISTS "storedName" TEXT;`);
        await pgPool.query(`ALTER TABLE files ADD COLUMN IF NOT EXISTS "downloadURL" TEXT;`);
        await pgPool.query(`ALTER TABLE files ADD COLUMN IF NOT EXISTS "uploadedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP;`);

        await pgPool.query(`
          CREATE TABLE IF NOT EXISTS redirects (
            "oldSlug" VARCHAR(255) PRIMARY KEY,
            "newSlug" VARCHAR(255) NOT NULL,
            "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
          );
        `);

        await pgPool.query(`CREATE INDEX IF NOT EXISTS idx_files_slug ON files(slug);`);
        await pgPool.query(`CREATE INDEX IF NOT EXISTS idx_files_slug_uploadedAt ON files(slug, "uploadedAt" DESC);`);
        await pgPool.query(`CREATE INDEX IF NOT EXISTS idx_files_storedName ON files("storedName");`);
        await pgPool.query(`CREATE INDEX IF NOT EXISTS idx_redirects_oldSlug ON redirects("oldSlug");`);
      } catch (err) {
        console.error("PostgreSQL table provisioning error:", err);
      }
    })();
  } catch (err) {
    console.error("Failed to initialize PostgreSQL pool:", err);
  }
} else {
  const dbDir = path.join(baseDir, "data");
  if (!fs.existsSync(dbDir)) {
    try {
      fs.mkdirSync(dbDir, { recursive: true });
    } catch (err) {
      console.error("Failed to create dbDir at", dbDir, err);
    }
  }

  const dbPath = path.join(dbDir, "fileshare.db");
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Database = require("better-sqlite3");
    sqliteDb = new Database(dbPath);
    try {
      sqliteDb?.pragma("journal_mode = WAL");
      sqliteDb?.pragma("synchronous = NORMAL");
      sqliteDb?.pragma("temp_store = MEMORY");
      sqliteDb?.pragma("cache_size = -64000");
      sqliteDb?.pragma("foreign_keys = ON");
    } catch {
      // Ephemeral filesystems may ignore WAL pragmas
    }

    sqliteDb?.exec(`
      CREATE TABLE IF NOT EXISTS pages (
        slug TEXT PRIMARY KEY,
        content TEXT DEFAULT '',
        isProtected INTEGER DEFAULT 0,
        passwordHash TEXT DEFAULT NULL,
        tokenVersion INTEGER DEFAULT 1,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS files (
        fileId TEXT PRIMARY KEY,
        slug TEXT NOT NULL,
        originalName TEXT NOT NULL,
        storedName TEXT NOT NULL,
        mimetype TEXT NOT NULL,
        size INTEGER NOT NULL,
        downloadURL TEXT NOT NULL,
        uploadedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (slug) REFERENCES pages(slug) ON DELETE CASCADE ON UPDATE CASCADE
      );

      CREATE TABLE IF NOT EXISTS redirects (
        oldSlug TEXT PRIMARY KEY,
        newSlug TEXT NOT NULL,
        createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_files_slug ON files(slug);
      CREATE INDEX IF NOT EXISTS idx_files_slug_uploadedAt ON files(slug, uploadedAt DESC);
      CREATE INDEX IF NOT EXISTS idx_files_storedName ON files(storedName);
      CREATE INDEX IF NOT EXISTS idx_redirects_oldSlug ON redirects(oldSlug);
    `);

    // Backfill tokenVersion column on pre-existing local SQLite databases.
    try {
      sqliteDb?.exec(`ALTER TABLE pages ADD COLUMN tokenVersion INTEGER DEFAULT 1;`);
    } catch {
      // Column already exists
    }
  } catch (err) {
    console.warn("better-sqlite3 unavailable, using in-memory fallback store:", err);
  }
}

export function getDbBackend(): DbBackend {
  if (pgPool) return "pg";
  if (sqliteDb) return "sqlite";
  return "memory";
}

function convertSqlForPg(sql: string): string {
  let paramCount = 0;
  let pgSql = sql.replace(/\?/g, () => {
    paramCount++;
    return `$${paramCount}`;
  });

  if (pgSql.toLowerCase().includes("insert or ignore into pages")) {
    pgSql = pgSql.replace(/insert or ignore into pages/i, "INSERT INTO pages");
    if (!pgSql.toLowerCase().includes("on conflict")) {
      pgSql += " ON CONFLICT (slug) DO NOTHING";
    }
  }

  if (pgSql.toLowerCase().includes("insert or replace into redirects")) {
    pgSql = pgSql.replace(/insert or replace into redirects/i, "INSERT INTO redirects");
    if (!pgSql.toLowerCase().includes("on conflict")) {
      pgSql += ` ON CONFLICT ("oldSlug") DO UPDATE SET "newSlug" = EXCLUDED."newSlug"`;
    }
  }

  pgSql = pgSql
    .replace(/(?<!")\bisProtected\b(?!")/gi, '"isProtected"')
    .replace(/(?<!")\bpasswordHash\b(?!")/gi, '"passwordHash"')
    .replace(/(?<!")\btokenVersion\b(?!")/gi, '"tokenVersion"')
    .replace(/(?<!")\bcreatedAt\b(?!")/gi, '"createdAt"')
    .replace(/(?<!")\bupdatedAt\b(?!")/gi, '"updatedAt"')
    .replace(/(?<!")\bfileId\b(?!")/gi, '"fileId"')
    .replace(/(?<!")\boriginalName\b(?!")/gi, '"originalName"')
    .replace(/(?<!")\bstoredName\b(?!")/gi, '"storedName"')
    .replace(/(?<!")\bdownloadURL\b(?!")/gi, '"downloadURL"')
    .replace(/(?<!")\buploadedAt\b(?!")/gi, '"uploadedAt"')
    .replace(/(?<!")\boldSlug\b(?!")/gi, '"oldSlug"')
    .replace(/(?<!")\bnewSlug\b(?!")/gi, '"newSlug"');

  return pgSql;
}

function normalizeRow(
  row: Record<string, unknown> | null | undefined
): Record<string, unknown> | null | undefined {
  if (!row) return row;
  const normalized: Record<string, unknown> = {};
  for (const key of Object.keys(row)) {
    const val = row[key];
    const lower = key.toLowerCase();
    if (lower === "isprotected") normalized.isProtected = Number(val);
    else if (lower === "passwordhash") normalized.passwordHash = val;
    else if (lower === "tokenversion") normalized.tokenVersion = val != null ? Number(val) : 1;
    else if (lower === "originalname") normalized.originalName = val;
    else if (lower === "storedname") normalized.storedName = val;
    else if (lower === "downloadurl") normalized.downloadURL = val;
    else if (lower === "fileid") normalized.fileId = val;
    else if (lower === "createdat") normalized.createdAt = val;
    else if (lower === "updatedat") normalized.updatedAt = val;
    else if (lower === "uploadedat") normalized.uploadedAt = val;
    else if (lower === "oldslug") normalized.oldSlug = val;
    else if (lower === "newslug") normalized.newSlug = val;
    else if (lower === "size") normalized.size = Number(val);
    else normalized[key] = val;
  }
  return normalized;
}

function memoryRun(sql: string, params: unknown[]) {
  const MAX_MEMORY_PAGES = 2000;
  const lower = sql.toLowerCase().replace(/\s+/g, " ").trim();
  if (lower.includes("insert into pages") || lower.includes("insert or ignore into pages")) {
    const slug = params[0] as string;
    const content = (params[1] as string | undefined) ?? "";
    const isProtected = (params[2] as number | undefined) ?? 0;
    const passwordHash = (params[3] as string | undefined) ?? null;
    if (!memoryStore.pages.has(slug)) {
      if (memoryStore.pages.size >= MAX_MEMORY_PAGES) {
        const oldestSlug = memoryStore.pages.keys().next().value;
        if (oldestSlug) {
          memoryStore.pages.delete(oldestSlug);
          for (const [id, file] of memoryStore.files.entries()) {
            if (file.slug === oldestSlug) {
              memoryStore.files.delete(id);
            }
          }
        }
      }
      memoryStore.pages.set(slug, {
        slug,
        content,
        isProtected,
        passwordHash,
        tokenVersion: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } else if (!lower.includes("insert or ignore")) {
      throw new Error(`UNIQUE constraint failed: pages.slug (${slug})`);
    } else {
      return { changes: 0 };
    }
  } else if (lower.includes("update pages")) {
    if (lower.includes("content =")) {
      const content = params[0] as string;
      const slug = params[1] as string;
      const page = memoryStore.pages.get(slug);
      if (!page) return { changes: 0 };
      if (lower.includes("isprotected = 0") && Number(page.isProtected) !== 0 && params[2] !== 1) {
        return { changes: 0 };
      }
      page.content = content;
      page.updatedAt = new Date().toISOString();
      memoryStore.pages.set(slug, page);
    } else if (lower.includes("isprotected = 0") || lower.includes("passwordhash = null")) {
      const [slug] = params as [string];
      const page = memoryStore.pages.get(slug) || { slug };
      page.isProtected = 0;
      page.passwordHash = null;
      page.tokenVersion = Number(page.tokenVersion ?? 1) + 1;
      page.updatedAt = new Date().toISOString();
      memoryStore.pages.set(slug, page);
    } else if (lower.includes("isprotected = 1")) {
      const [passwordHash, slug] = params as [string, string];
      const page = memoryStore.pages.get(slug) || { slug };
      page.isProtected = 1;
      page.passwordHash = passwordHash;
      page.tokenVersion = Number(page.tokenVersion ?? 1) + 1;
      page.updatedAt = new Date().toISOString();
      memoryStore.pages.set(slug, page);
    } else if (lower.includes("isprotected =") && lower.includes("passwordhash =")) {
      if (params.length === 3) {
        const [isProtected, passwordHash, slug] = params as [number, string | null, string];
        const page = memoryStore.pages.get(slug) || { slug };
        page.isProtected = isProtected;
        page.passwordHash = passwordHash;
        page.updatedAt = new Date().toISOString();
        memoryStore.pages.set(slug, page);
      } else {
        const [slug] = params as [string];
        const page = memoryStore.pages.get(slug) || { slug };
        page.isProtected = 0;
        page.passwordHash = null;
        page.updatedAt = new Date().toISOString();
        memoryStore.pages.set(slug, page);
      }
    } else if (lower.includes("set slug =")) {
      const [newSlug, oldSlug] = params as [string, string];
      const page = memoryStore.pages.get(oldSlug);
      if (page) {
        memoryStore.pages.delete(oldSlug);
        page.slug = newSlug;
        page.updatedAt = new Date().toISOString();
        memoryStore.pages.set(newSlug, page);
      }
    } else if (lower.includes("set updatedat =")) {
      const [slug] = params as [string];
      const page = memoryStore.pages.get(slug);
      if (page) {
        page.updatedAt = new Date().toISOString();
        memoryStore.pages.set(slug, page);
      }
    }
  } else if (lower.includes("delete from pages")) {
    const [slug] = params as [string];
    memoryStore.pages.delete(slug);
    for (const [id, file] of memoryStore.files.entries()) {
      if (file.slug === slug) {
        memoryStore.files.delete(id);
      }
    }
  } else if (lower.includes("insert into files")) {
    const [fileId, slug, originalName, storedName, mimetype, size, downloadURL] = params as [
      string,
      string,
      string,
      string,
      string,
      number,
      string
    ];
    memoryStore.files.set(fileId, {
      fileId,
      slug,
      originalName,
      storedName,
      mimetype,
      size,
      downloadURL,
      uploadedAt: new Date().toISOString(),
    });
  } else if (lower.includes("update files") && lower.includes("set slug =")) {
    const [newSlug, oldSlug] = params as [string, string];
    for (const file of memoryStore.files.values()) {
      if (file.slug === oldSlug) {
        file.slug = newSlug;
      }
    }
  } else if (lower.includes("delete from files")) {
    if (lower.includes("where fileid = ? and slug = ?")) {
      const [fileId, slug] = params as [string, string];
      const existing = memoryStore.files.get(fileId);
      if (existing && existing.slug === slug) {
        memoryStore.files.delete(fileId);
      }
    } else if (lower.includes("where slug = ?")) {
      const [slug] = params as [string];
      for (const [id, file] of memoryStore.files.entries()) {
        if (file.slug === slug) {
          memoryStore.files.delete(id);
        }
      }
    } else {
      const [fileId] = params as [string];
      memoryStore.files.delete(fileId);
    }
  } else if (lower.includes("insert into redirects") || lower.includes("insert or replace into redirects")) {
    const [oldSlug, newSlug] = params as [string, string];
    memoryStore.redirects.set(oldSlug, { oldSlug, newSlug, createdAt: new Date().toISOString() });
  }
  return { changes: 1 };
}

function memoryGet(sql: string, params: unknown[]) {
  const lower = sql.toLowerCase().replace(/\s+/g, " ").trim();
  if (lower.includes("from pages")) {
    const [slug] = params as [string];
    return memoryStore.pages.get(slug) || undefined;
  } else if (lower.includes("from files")) {
    if (lower.includes("where storedname = ?")) {
      const [storedName] = params as [string];
      for (const file of memoryStore.files.values()) {
        if (file.storedName === storedName) {
          return file;
        }
      }
      return undefined;
    }
    if (lower.includes("where fileid = ? and slug = ?")) {
      const [fileId, slug] = params as [string, string];
      const file = memoryStore.files.get(fileId);
      return file && file.slug === slug ? file : undefined;
    }
    const [fileId] = params as [string];
    if (fileId) {
      return memoryStore.files.get(fileId) || undefined;
    }
  } else if (lower.includes("from redirects")) {
    const [oldSlug] = params as [string];
    return memoryStore.redirects.get(oldSlug) || undefined;
  }
  return undefined;
}

function memoryAll(sql: string, params: unknown[]) {
  const lower = sql.toLowerCase().replace(/\s+/g, " ").trim();
  if (lower.includes("from pages")) {
    if (lower.includes("where slug in (")) {
      const slugs = params.map(String);
      return slugs
        .filter((s) => memoryStore.pages.has(s))
        .map((s) => memoryStore.pages.get(s) as Record<string, unknown>);
    }
    if (lower.includes("where slug = ?")) {
      const s = String(params[0] ?? "");
      const p = memoryStore.pages.get(s);
      return p ? [p] : [];
    }
    return Array.from(memoryStore.pages.values());
  }
  if (lower.includes("from files")) {
    const [slug] = params as [string];
    return Array.from(memoryStore.files.values())
      .filter((f) => f.slug === slug)
      .sort((a, b) => String(b.uploadedAt ?? "").localeCompare(String(a.uploadedAt ?? "")));
  }
  return [];
}

async function queryPgWithRetry(sql: string, params: unknown[], client?: PgPoolClient) {
  const target = client ?? pgPool;
  if (!target) throw new Error("pgPool unavailable");
  if (pgReadyPromise) {
    await pgReadyPromise;
  }
  const pgSql = convertSqlForPg(sql);
  const flattenedParams = params.flat();

  try {
    return await target.query(pgSql, flattenedParams);
  } catch (err: unknown) {
    const msg = String(err);
    if (
      !client &&
      (msg.includes("terminated unexpectedly") ||
        msg.includes("closed") ||
        msg.includes("ECONNRESET") ||
        msg.includes("socket"))
    ) {
      await new Promise((r) => setTimeout(r, 200));
      return await target.query(pgSql, flattenedParams);
    }
    throw err;
  }
}

function createExecutor(pgClient?: PgPoolClient): DbExecutor {
  return {
    prepare: (sql: string) => ({
      get: async (...params: unknown[]) => {
        if (pgClient || pgPool) {
          const res = await queryPgWithRetry(sql, params, pgClient);
          return res.rows.length > 0 ? normalizeRow(res.rows[0]) : undefined;
        }
        if (sqliteDb) {
          return sqliteDb.prepare(sql).get(...params);
        }
        return memoryGet(sql, params);
      },
      run: async (...params: unknown[]) => {
        if (pgClient || pgPool) {
          const res = await queryPgWithRetry(sql, params, pgClient);
          return { changes: res.rowCount ?? 0 };
        }
        if (sqliteDb) {
          return sqliteDb.prepare(sql).run(...params);
        }
        return memoryRun(sql, params);
      },
      all: async (...params: unknown[]) => {
        if (pgClient || pgPool) {
          const res = await queryPgWithRetry(sql, params, pgClient);
          return res.rows.map(normalizeRow);
        }
        if (sqliteDb) {
          return sqliteDb.prepare(sql).all(...params);
        }
        return memoryAll(sql, params);
      },
    }),
  };
}

const baseExecutor = createExecutor();

/**
 * Executes multiple database operations atomically where supported (PG pool client
 * `BEGIN`/`COMMIT`/`ROLLBACK`; SQLite serialized `BEGIN IMMEDIATE`/`COMMIT`/`ROLLBACK`).
 */
export async function runInTransaction<T>(fn: (tx: DbExecutor) => Promise<T>): Promise<T> {
  if (pgPool && pgPool.connect) {
    if (pgReadyPromise) await pgReadyPromise;
    const client = await pgPool.connect();
    try {
      await client.query("BEGIN");
      const txExecutor = createExecutor(client);
      const result = await fn(txExecutor);
      await client.query("COMMIT");
      return result;
    } catch (err) {
      try {
        await client.query("ROLLBACK");
      } catch {}
      throw err;
    } finally {
      client.release();
    }
  }

  if (sqliteDb) {
    const runTx = async () => {
      sqliteDb!.exec("BEGIN IMMEDIATE");
      try {
        const result = await fn(baseExecutor);
        sqliteDb!.exec("COMMIT");
        return result;
      } catch (err) {
        try {
          sqliteDb!.exec("ROLLBACK");
        } catch {}
        throw err;
      }
    };
    const next = sqliteTxChain.then(runTx, runTx);
    sqliteTxChain = next.catch(() => undefined);
    return next;
  }

  return fn(baseExecutor);
}

/** Lightweight database connectivity check for `/api/health`. */
export async function pingDatabase(): Promise<boolean> {
  try {
    if (pgPool) {
      if (pgReadyPromise) await pgReadyPromise;
      await pgPool.query("SELECT 1");
      return true;
    }
    if (sqliteDb) {
      sqliteDb.prepare("SELECT 1").get();
      return true;
    }
    return true;
  } catch {
    return false;
  }
}

const db = {
  prepare: baseExecutor.prepare,
  transaction: runInTransaction,
  getBackend: getDbBackend,
  ping: pingDatabase,
};

export default db;
