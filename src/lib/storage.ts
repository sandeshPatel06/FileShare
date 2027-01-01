import fs from "fs";
import path from "path";
import { deleteFromB2, hasB2Storage } from "@/lib/b2";

const isServerless = Boolean(
  process.env.NETLIFY || process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME
);

/** Root writable directory (`cwd` locally/Render, `/tmp` on ephemeral serverless). */
export function getRuntimeDataRoot(): string {
  return isServerless ? "/tmp" : process.cwd();
}

/** Canonical directory where local uploaded assets are stored. */
export function getUploadsDir(): string {
  return path.join(getRuntimeDataRoot(), "uploads");
}

/** Ensures a directory exists without throwing on concurrent races. */
export async function ensureUploadsDir(): Promise<string> {
  const dir = getUploadsDir();
  await fs.promises.mkdir(dir, { recursive: true });
  return dir;
}

/**
 * Resolves a stored file path safely within the uploads directory.
 * Returns `null` if path traversal is attempted.
 */
export function resolveUploadPath(storedName: string): { safeName: string; filePath: string } | null {
  const safeName = path.basename(storedName);
  if (!safeName || safeName === "." || safeName === "..") {
    return null;
  }
  const uploadsDir = getUploadsDir();
  const resolvedRoot = path.resolve(uploadsDir);
  const resolvedTarget = path.resolve(uploadsDir, safeName);

  if (!resolvedTarget.startsWith(`${resolvedRoot}${path.sep}`)) {
    return null;
  }
  return { safeName, filePath: resolvedTarget };
}

/** Async existence / size check using `fs.promises.stat` to avoid blocking the event loop. */
export async function statLocalUpload(filePath: string): Promise<fs.Stats | null> {
  try {
    return await fs.promises.stat(filePath);
  } catch {
    return null;
  }
}

/** Removes a local file if it exists (ignores ENOENT). */
export async function unlinkLocalFile(filePath: string): Promise<void> {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (error: unknown) {
    const code =
      error && typeof error === "object" && "code" in error
        ? (error as { code?: string }).code
        : undefined;
    if (code !== "ENOENT") {
      console.warn("[Storage] Failed to remove local file:", path.basename(filePath));
    }
  }
}

/** Removes a stored asset from both local disk and Backblaze B2 (if enabled). */
export async function removeStoredAsset(storedName: string): Promise<void> {
  const resolved = resolveUploadPath(storedName);
  if (resolved) {
    await unlinkLocalFile(resolved.filePath);
  }
  if (hasB2Storage()) {
    await deleteFromB2(path.basename(storedName));
  }
}
