import { showToast } from "@/components/ui/Toast";

function buildZipDownloadUrl(slug: string, includeNotes: boolean, token?: string | null): string {
  const params = new URLSearchParams();
  if (includeNotes) params.set("includeNotes", "1");
  if (token) params.set("token", token);
  const qs = params.toString();
  return `/api/pages/${encodeURIComponent(slug)}/files/zip${qs ? `?${qs}` : ""}`;
}

function triggerBrowserDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export async function exportAllAsZip(options: {
  slug: string;
  content: string;
  token?: string | null;
  onProgress?: (status: string) => void;
}) {
  const { slug, content, token, onProgress } = options;

  try {
    onProgress?.("Saving latest notes…");
    // Flush current local editor text so the streamed ZIP reflects the latest edits.
    await fetch(`/api/pages/${encodeURIComponent(slug)}/content`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content }),
    }).catch(() => undefined);

    onProgress?.("Starting ZIP download…");
    const zipUrl = buildZipDownloadUrl(slug, true, token);
    triggerBrowserDownload(zipUrl, `${slug}-full-export.zip`);
    showToast("Workspace ZIP download started!", "success");
  } catch (err) {
    console.error("ZIP export failed:", err);
    showToast("Failed to start ZIP export", "error");
  } finally {
    onProgress?.("");
  }
}

export async function exportFilesOnlyAsZip(options: {
  slug: string;
  files: { originalName: string; downloadURL: string }[];
  token?: string | null;
  onProgress?: (status: string) => void;
  onPercent?: (percent: number) => void;
}) {
  const { slug, files, token, onProgress, onPercent } = options;
  if (!files || files.length === 0) {
    showToast("No files to download", "info");
    return;
  }

  try {
    onProgress?.("Preparing ZIP download…");
    onPercent?.(65);
    const zipUrl = buildZipDownloadUrl(slug, false, token);
    triggerBrowserDownload(zipUrl, `${slug}-files.zip`);
    onPercent?.(100);
    showToast(`Downloading ${files.length} files as ZIP!`, "success");
  } catch (err) {
    console.error("ZIP download failed:", err);
    showToast("Failed to download files as ZIP", "error");
  } finally {
    onProgress?.("");
  }
}
