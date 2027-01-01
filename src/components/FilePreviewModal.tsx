"use client";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { FileItem } from "@/hooks/useFileList";
import { Download, ExternalLink, FileText, FileCode, Loader2, Copy, CheckCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { showToast } from "@/components/ui/Toast";
import { copyToClipboard } from "@/lib/clipboard";

interface FilePreviewModalProps {
  file:    FileItem | null;
  token?:  string | null;
  open:    boolean;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatUserLocalDateTime(seconds: number): string {
  const d = new Date(seconds * 1000);
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    timeZoneName: "short",
  });
}

export function FilePreviewModal({ file, token, open, onClose }: FilePreviewModalProps) {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loadingText, setLoadingText] = useState(false);
  const [copied, setCopied]           = useState(false);

  const isImage = file?.mimetype.startsWith("image/");
  const isVideo = file?.mimetype.startsWith("video/");
  const isAudio = file?.mimetype.startsWith("audio/");
  const isPDF   = file?.mimetype === "application/pdf" || file?.originalName.toLowerCase().endsWith(".pdf");

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const relativePath = file
    ? token && !file.downloadURL.includes("token=")
      ? `${file.downloadURL}${file.downloadURL.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`
      : file.downloadURL
    : "";
  const previewUrl = relativePath;
  const fullDownloadUrl = relativePath ? (relativePath.startsWith("http") ? relativePath : `${origin}${relativePath}`) : "";

  const isTextLike = file && (
    file.mimetype.startsWith("text/") ||
    file.mimetype.includes("json") ||
    file.mimetype.includes("javascript") ||
    file.mimetype.includes("typescript") ||
    file.mimetype.includes("xml") ||
    file.mimetype.includes("csv") ||
    file.mimetype.includes("markdown") ||
    file.originalName.endsWith(".txt") ||
    file.originalName.endsWith(".md") ||
    file.originalName.endsWith(".json") ||
    file.originalName.endsWith(".csv") ||
    file.originalName.endsWith(".js") ||
    file.originalName.endsWith(".ts") ||
    file.originalName.endsWith(".tsx") ||
    file.originalName.endsWith(".jsx") ||
    file.originalName.endsWith(".html") ||
    file.originalName.endsWith(".css") ||
    file.originalName.endsWith(".py") ||
    file.originalName.endsWith(".sh") ||
    file.originalName.endsWith(".log")
  );

  useEffect(() => {
    if (!open || !file || !isTextLike) return;

    let active = true;

    const loadPreviewText = async () => {
      setLoadingText(true);
      try {
        const res = await fetch(previewUrl);
        const text = await res.text();
        if (active) setTextContent(text);
      } catch {
        if (active) setTextContent("Failed to load text preview.");
      } finally {
        if (active) setLoadingText(false);
      }
    };

    loadPreviewText();

    return () => {
      active = false;
    };
  }, [open, file, isTextLike, previewUrl]);

  async function handleCopyLink() {
    if (!file) return;
    const ok = await copyToClipboard(fullDownloadUrl);
    if (ok) {
      setCopied(true);
      showToast("Direct file link copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2000);
    } else {
      showToast("Failed to copy link", "error");
    }
  }

  if (!open || !file) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={file.originalName}
      maxWidth="max-w-lg sm:max-w-xl md:max-w-2xl"
      footer={
        <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center sm:justify-end gap-2 w-full">
          <Button variant="secondary" size="md" onClick={onClose} className="font-bold w-full sm:w-auto min-h-12 sm:min-h-10">
            Close
          </Button>
          <a href={fullDownloadUrl} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto block">
            <Button variant="outline" size="md" icon={<ExternalLink size={16} />} className="font-bold w-full min-h-12 sm:min-h-10">
              Open<span className="hidden sm:inline"> in New Tab</span>
            </Button>
          </a>
          <a href={fullDownloadUrl} download={file.originalName} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto sm:flex-1 block">
            <Button variant="primary" size="md" icon={<Download size={16} />} className="w-full font-extrabold min-h-12 sm:min-h-10">
              Download<span className="hidden sm:inline"> File</span>
            </Button>
          </a>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4 text-center pt-2 w-full min-w-0 max-w-full overflow-x-hidden">
        {/* Preview Frame — single bounded media area */}
        <div className="glass-layer-1 w-full min-w-0 max-w-full min-h-[160px] max-h-[45dvh] sm:max-h-[50vh] rounded-xl flex items-center justify-center overflow-hidden p-4 relative shadow-inner shrink-0">
          {isImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={previewUrl}
              alt={file.originalName}
              decoding="async"
              loading="lazy"
              className="max-h-[40dvh] sm:max-h-[46vh] w-auto max-w-full object-contain rounded-lg shadow-md"
            />
          ) : isVideo ? (
            <video
              src={previewUrl}
              controls
              autoPlay={false}
              className="max-h-[40dvh] sm:max-h-[46vh] w-full h-auto max-w-full rounded-lg"
            />
          ) : isAudio ? (
            <div className="glass-layer-2 w-full min-w-0 p-4 sm:p-6 flex flex-col items-center justify-center gap-4 rounded-lg">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[var(--badge-bg)] border border-[var(--badge-border)] flex items-center justify-center text-[var(--accent-indigo)] animate-pulse">
                <FileCode size={24} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)] font-mono w-full max-w-full truncate text-center min-w-0">{file.originalName}</p>
              <audio src={previewUrl} controls className="w-full max-w-md" />
            </div>
          ) : isPDF ? (
            <div className="glass-layer-2 w-full min-w-0 p-4 sm:p-6 flex flex-col items-center justify-center gap-4 rounded-lg">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] flex items-center justify-center text-[var(--status-warning-text)] shadow-sm">
                <FileText size={28} />
              </div>
              <div className="w-full min-w-0">
                <p className="text-sm font-bold text-[var(--text-main)] w-full max-w-full truncate text-center min-w-0">{file.originalName}</p>
                <p className="text-xs font-mono text-[var(--text-muted)] mt-1 font-semibold">
                  PDF Document · {formatBytes(file.size)}
                </p>
              </div>
              <div className="w-full flex items-center justify-center gap-2 mt-2">
                <a href={fullDownloadUrl} target="_blank" rel="noopener noreferrer" className="flex-1 max-w-xs">
                  <Button variant="primary" size="md" icon={<ExternalLink size={16} />} className="w-full font-extrabold min-h-12 sm:min-h-10">
                    Open PDF Document
                  </Button>
                </a>
              </div>
            </div>
          ) : isTextLike ? (
            <div className="glass-layer-2 w-full min-w-0 max-w-full h-[36vh] min-h-[160px] max-h-[280px] overflow-y-auto overflow-x-hidden overscroll-contain p-4 font-mono text-xs text-[var(--text-main)] rounded-lg text-left select-text">
              {loadingText ? (
                <div className="h-full flex flex-col items-center justify-center text-[var(--text-muted)] gap-2">
                  <Loader2 size={20} className="animate-spin text-[var(--accent-indigo)]" />
                  <span>Loading text content…</span>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap break-words break-all max-w-full min-w-0">{textContent}</pre>
              )}
            </div>
          ) : (
            <div className="w-full min-w-0 text-center p-4 sm:p-6 flex flex-col items-center justify-center">
              <div className="glass-layer-2 w-12 h-12 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center text-[var(--accent-indigo)] mb-2 shadow-inner">
                <FileText size={24} />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)] w-full max-w-full truncate text-center min-w-0">{file.originalName}</p>
              <p className="glass-layer-2 text-xs font-mono text-[var(--text-muted)] mt-2 px-4 py-1 rounded-full max-w-full truncate text-center">
                {file.mimetype || "Binary File"} · {formatBytes(file.size)}
              </p>
            </div>
          )}
        </div>

        {/* Direct Link Input Bar */}
        <div className="glass-input w-full min-w-0 max-w-full flex items-center rounded-xl p-1 shrink-0">
          <input
            readOnly
            value={fullDownloadUrl}
            aria-label="Direct file download link"
            className="flex-1 min-w-0 w-full px-3 py-2 text-xs text-[var(--text-main)] bg-transparent outline-none font-mono truncate select-all font-bold"
          />
          <Button
            size="md"
            variant={copied ? "success" : "secondary"}
            icon={copied ? <CheckCheck size={15} className="text-white" /> : <Copy size={15} />}
            onClick={handleCopyLink}
            className="font-bold shrink-0 whitespace-nowrap min-h-10 px-4 text-xs"
          >
            {copied ? "Copied!" : "Copy Link"}
          </Button>
        </div>

        {file.uploadedAt && (
          <div className="text-xs font-mono text-[var(--text-muted)] flex flex-wrap items-center justify-between gap-2 w-full px-2">
            <span>Size: {formatBytes(file.size)}</span>
            <span title="Converted to your local browser timezone">
              Uploaded: {formatUserLocalDateTime(file.uploadedAt.seconds)}
            </span>
          </div>
        )}
      </div>
    </Modal>
  );
}
