"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UploadCloud, FolderOpen, FileUp, LayoutGrid, LayoutList, X, Download, Check, Loader2, QrCode } from "lucide-react";
import { useFileList, FileItem } from "@/hooks/useFileList";
import { FileCard } from "@/components/FileCard";
import { showToast } from "@/components/ui/Toast";
import { SearchExpand } from "@/components/ui/SearchExpand";
import { GlidingTabs } from "@/components/ui/GlidingTabs";

interface FilePanelProps {
  slug:  string;
  token: string | null;
}

interface UploadProgressItem {
  id: string;
  name: string;
  percent: number;
  loadedFormatted: string;
  totalFormatted: string;
  speedFormatted: string;
  etaFormatted?: string;
}

type FileCategory = "all" | "images" | "docs" | "code" | "media";

const CATEGORIES: { id: FileCategory; label: string }[] = [
  { id: "all",    label: "All" },
  { id: "images", label: "Images" },
  { id: "docs",   label: "Docs" },
  { id: "code",   label: "Code" },
  { id: "media",  label: "Media" },
];

const VIEW_MODES = [
  { id: "list", label: "List view", icon: LayoutList },
  { id: "grid", label: "Grid view", icon: LayoutGrid },
] as const;

const CATEGORY_RULES: Record<Exclude<FileCategory, "all">, { mime: (m: string) => boolean; exts: Set<string> }> = {
  images: {
    mime: (m) => m.startsWith("image/"),
    exts: new Set(["jpg", "jpeg", "png", "gif", "webp", "svg", "ico", "bmp"]),
  },
  media: {
    mime: (m) => m.startsWith("audio/") || m.startsWith("video/"),
    exts: new Set(["mp3", "wav", "ogg", "flac", "mp4", "webm", "mkv", "avi", "mov"]),
  },
  docs: {
    mime: (m) => m === "application/pdf" || /document|word|spreadsheet|presentation/.test(m),
    exts: new Set(["pdf", "doc", "docx", "txt", "rtf", "odt", "xls", "xlsx", "csv", "ppt", "pptx"]),
  },
  code: {
    mime: (m) => m.startsWith("text/") || /json|javascript|typescript|xml/.test(m),
    exts: new Set(["js", "ts", "tsx", "jsx", "py", "html", "css", "json", "sh", "c", "cpp", "go", "rs", "java", "php", "sql", "md", "yaml", "yml"]),
  },
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec <= 0) return "0 KB/s";
  if (bytesPerSec >= 1024 * 1024) {
    return (bytesPerSec / (1024 * 1024)).toFixed(1) + " MB/s";
  }
  return Math.round(bytesPerSec / 1024) + " KB/s";
}

function formatEta(seconds: number): string {
  if (seconds <= 0 || !isFinite(seconds)) return "";
  if (seconds >= 3600) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m left`;
  }
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s}s left`;
  }
  return `${Math.ceil(seconds)}s left`;
}

function calcProgress(loaded: number, total: number, startTime: number) {
  const percent = Math.min(99, Math.round((loaded / total) * 100));
  const elapsed = (Date.now() - startTime) / 1000 || 0.1;
  const speedBytesSec = loaded / elapsed;
  const remainingBytes = Math.max(0, total - loaded);
  const remainingSeconds = speedBytesSec > 0 ? remainingBytes / speedBytesSec : 0;
  return {
    percent,
    loadedFormatted: formatBytes(loaded),
    totalFormatted: formatBytes(total),
    speedFormatted: formatSpeed(speedBytesSec),
    etaFormatted: formatEta(remainingSeconds),
  };
}

function matchCategory(file: FileItem, cat: FileCategory): boolean {
  if (cat === "all") return true;
  const rule = CATEGORY_RULES[cat];
  if (!rule) return true;
  const mime = file.mimetype.toLowerCase();
  const ext = file.originalName.includes(".")
    ? file.originalName.slice(file.originalName.lastIndexOf(".") + 1).toLowerCase()
    : "";
  return rule.mime(mime) || rule.exts.has(ext);
}

export function FilePanel({ slug, token }: FilePanelProps) {
  const { files, loading } = useFileList(slug, token);
  const [dragging,       setDragging]       = useState(false);
  const [searchQuery,    setSearchQuery]    = useState("");
  const [activeCategory, setActiveCategory] = useState<FileCategory>("all");
  const [viewLayout,     setViewLayout]     = useState<"list" | "grid">("list");
  const [uploadProgress, setUploadProgress] = useState<Record<string, UploadProgressItem>>({});
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [zipStatus,      setZipStatus]      = useState("");
  const [zipPercent,     setZipPercent]     = useState(0);
  const [zipDone,        setZipDone]        = useState(false);
  const activeXhrs = useRef<Record<string, XMLHttpRequest>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const dragCounter = useRef(0);
  const dragBadgeRef = useRef<HTMLDivElement>(null);
  const dragMotionRef = useRef({ lastX: 0, lastTime: 0 });

  const cleanupUpload = useCallback((id: string, abort = false) => {
    if (abort && activeXhrs.current[id]) {
      activeXhrs.current[id].abort();
    }
    delete activeXhrs.current[id];
    setUploadProgress((prev) => {
      if (!(id in prev)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const cancelUpload = useCallback((id: string) => {
    cleanupUpload(id, true);
    showToast("Upload cancelled", "info");
  }, [cleanupUpload]);

  // Abort pending uploads on component unmount
  useEffect(() => {
    const xhrs = activeXhrs.current;
    return () => {
      Object.values(xhrs).forEach((xhr) => xhr.abort());
    };
  }, []);

  const handleDownloadAllZip = useCallback(async () => {
    if (downloadingZip || files.length === 0) return;
    setDownloadingZip(true);
    setZipDone(false);
    setZipPercent(8);
    try {
      const { exportFilesOnlyAsZip } = await import("@/lib/exportZip");
      await exportFilesOnlyAsZip({
        slug,
        files,
        token,
        onProgress: setZipStatus,
        onPercent: setZipPercent,
      });
      setZipDone(true);
      setTimeout(() => {
        setZipDone(false);
        setZipPercent(0);
      }, 900);
    } catch {
      showToast("Failed to generate ZIP", "error");
      setZipPercent(0);
    } finally {
      setDownloadingZip(false);
      setZipStatus("");
    }
  }, [downloadingZip, files, slug, token]);

  const uploadFile = useCallback(async (file: File) => {
    if (file.size > 500 * 1024 * 1024) {
      showToast(`File exceeds 500 MB limit: ${file.name}`, "error");
      return;
    }

    const uploadId = `${file.name}-${Date.now()}-${Math.random()}`;
    const startTime = Date.now();
    const formattedTotal = formatBytes(file.size);

    setUploadProgress((prev) => ({
      ...prev,
      [uploadId]: {
        id: uploadId,
        name: file.name,
        percent: 0,
        loadedFormatted: "0 Bytes",
        totalFormatted: formattedTotal,
        speedFormatted: "Starting...",
        etaFormatted: "",
      },
    }));

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });

    try {
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        activeXhrs.current[uploadId] = xhr;
        const formData = new FormData();
        formData.append("file", file);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const metrics = calcProgress(e.loaded, e.total, startTime);
            setUploadProgress((prev) => (prev[uploadId] ? {
              ...prev,
              [uploadId]: { ...prev[uploadId], ...metrics },
            } : prev));
          }
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            setUploadProgress((prev) => (prev[uploadId] ? {
              ...prev,
              [uploadId]: {
                ...prev[uploadId],
                percent: 100,
                loadedFormatted: formattedTotal,
                speedFormatted: "Done",
                etaFormatted: "",
              },
            } : prev));
            showToast(`${file.name} uploaded successfully`, "success");
            setTimeout(() => cleanupUpload(uploadId), 1000);
            resolve();
          } else {
            let errorMsg = `Upload failed for ${file.name}`;
            try {
              const res = JSON.parse(xhr.responseText);
              if (res.error) errorMsg = res.error;
            } catch {}
            showToast(errorMsg, "error");
            cleanupUpload(uploadId);
            reject(new Error(errorMsg));
          }
        };

        xhr.onerror = () => {
          showToast(`Connection error during upload of ${file.name}`, "error");
          cleanupUpload(uploadId);
          reject(new Error("Connection error"));
        };

        xhr.open("POST", `/api/pages/${slug}/files/upload`, true);
        if (token) {
          xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }
        xhr.send(formData);
      });
    } catch {
      // Handled in callbacks
    }
  }, [slug, token, cleanupUpload]);

  const handleFiles = useCallback((fileList: FileList | null) => {
    if (!fileList) return;
    Array.from(fileList).forEach(uploadFile);
  }, [uploadFile]);

  useEffect(() => {
    const handleGlobalDrop = (e: Event) => {
      const customEvent = e as CustomEvent<FileList>;
      if (customEvent.detail) {
        handleFiles(customEvent.detail);
      }
    };
    window.addEventListener("fileshare:drop-upload", handleGlobalDrop);
    return () => window.removeEventListener("fileshare:drop-upload", handleGlobalDrop);
  }, [handleFiles]);

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current += 1;
    dragMotionRef.current = { lastX: e.clientX, lastTime: performance.now() };
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setDragging(true);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
    const badge = dragBadgeRef.current;
    if (!badge) return;
    const now = performance.now();
    const dt = Math.max(12, now - dragMotionRef.current.lastTime);
    const vx = (e.clientX - dragMotionRef.current.lastX) / dt;
    dragMotionRef.current = { lastX: e.clientX, lastTime: now };
    const tilt = Math.max(-14, Math.min(14, vx * 11));
    badge.style.transform = `rotate(${tilt.toFixed(2)}deg) scale(${Math.min(1.08, 1 + Math.abs(vx) * 0.04).toFixed(3)})`;
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setDragging(false);
      if (dragBadgeRef.current) dragBadgeRef.current.style.transform = "";
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setDragging(false);
    if (dragBadgeRef.current) dragBadgeRef.current.style.transform = "";
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleKeyDownBrowse = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return files.filter((f) => {
      const matchesSearch = !q || f.originalName.toLowerCase().includes(q) || f.mimetype.toLowerCase().includes(q);
      return matchesSearch && matchCategory(f, activeCategory);
    });
  }, [files, searchQuery, activeCategory]);

  const uploadItems = Object.values(uploadProgress);

  return (
    <aside
      aria-label="Files manager"
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="flex flex-col flex-1 h-full min-h-0 min-w-0 overflow-hidden bg-transparent transition-colors select-none relative"
    >
      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        multiple
        aria-label="Upload files to space vault"
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {/* Full-panel Drag Overlay when dragging files over active vault */}
      {dragging && files.length > 0 && (
        <div
          aria-hidden="true"
          className="glass-layer-3 absolute inset-0 z-30 border-2 border-dashed border-[var(--accent-primary)] rounded-xl m-2 flex flex-col items-center justify-center gap-2 pointer-events-none transition-all"
        >
          <div
            ref={dragBadgeRef}
            className="w-12 h-12 rounded-full bg-[var(--badge-bg)] text-[var(--accent-primary)] flex items-center justify-center transition-transform duration-150 ease-out"
          >
            <UploadCloud size={24} />
          </div>
          <p className="text-sm font-semibold text-[var(--accent-primary)]">
            Drop files to upload
          </p>
          <p className="text-xs font-mono text-[var(--text-muted)]">
            Up to 500 MB per file · Starts uploading right away
          </p>
        </div>
      )}

      {/* Header Toolbar */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-color)] bg-transparent shrink-0 min-h-12 gap-2">
        <div className="flex items-center gap-2 text-[var(--text-main)] min-w-0 flex-1 truncate">
          <FolderOpen size={16} className="text-[var(--accent-primary)] shrink-0" />
          <h2 className="text-xs uppercase tracking-wider font-mono font-bold text-[var(--text-main)]">
            Files
          </h2>
          <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-[var(--badge-bg)] border border-[var(--badge-border)] text-[var(--badge-text)] ml-1 shrink-0 whitespace-nowrap">
            {files.length}
          </span>
        </div>

        {/* Actions: Button-to-Progress ZIP All & Tab Pill Glide Layout */}
        <div className="flex items-center gap-2 shrink-0">
          {files.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAllZip}
              disabled={downloadingZip}
              aria-label={downloadingZip ? (zipStatus || "Preparing ZIP download") : "Download all files as ZIP archive"}
              className={`relative overflow-hidden flex items-center justify-center gap-1.5 min-h-11 sm:min-h-8 border text-xs font-semibold cursor-pointer disabled:cursor-wait transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                downloadingZip
                  ? "w-28 px-3 py-1 rounded-full bg-[var(--input-bg)] border-[var(--accent-primary)] text-[var(--text-main)]"
                  : zipDone
                    ? "w-24 px-3 py-1 rounded-lg bg-[var(--btn-primary-bg)] border-[var(--btn-primary-border)] text-white"
                    : "min-w-11 sm:min-w-0 px-3 py-1 rounded-lg bg-[var(--badge-bg)] hover:bg-[var(--accent-primary)]/20 border-[var(--badge-border)] text-[var(--accent-text)]"
              }`}
              title={downloadingZip ? (zipStatus || "Zipping archive…") : "Download all files as ZIP archive"}
            >
              {downloadingZip && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[var(--accent-primary)]/30 border-r border-[var(--accent-primary)] transition-[width] duration-200 ease-out"
                  style={{ width: `${Math.max(8, zipPercent)}%` }}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {downloadingZip ? (
                  <>
                    <span className="font-mono tabular-nums">{zipPercent}%</span>
                  </>
                ) : zipDone ? (
                  <>
                    <Check size={14} />
                    <span>Ready</span>
                  </>
                ) : (
                  <>
                    <Download size={14} />
                    <span className="sm:hidden">ZIP</span>
                    <span className="hidden sm:inline">ZIP All</span>
                  </>
                )}
              </span>
            </button>
          )}

          <GlidingTabs
            value={viewLayout}
            onChange={setViewLayout}
            ariaLabel="Files view layout"
            options={VIEW_MODES.map(({ id, label, icon: Icon }) => ({
              value: id,
              ariaLabel: label,
              label: <Icon size={14} />,
            }))}
          />
        </div>
      </header>

      {/* Search Expand & Category Filter Strip (inline on wide sidebar, wraps cleanly on narrow/expand) */}
      {files.length > 0 && (
        <section aria-label="Search and category filters" className="px-3 sm:px-4 py-2 shrink-0 border-b border-[var(--border-color)]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <SearchExpand
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search files…"
              ariaLabel="Search files"
            />

            <div className="min-w-[min(10rem,100%)] flex-1">
              <GlidingTabs
                value={activeCategory}
                onChange={setActiveCategory}
                ariaLabel="File category filter"
                wrap
                className="w-full"
                options={CATEGORIES.map((cat) => ({
                  value: cat.id,
                  label: cat.label,
                }))}
              />
            </div>
          </div>
        </section>
      )}

      {/* Panel Scrollable Content: single scroll node */}
      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-4 space-y-2 min-h-0 min-w-0 max-w-full"
      >
        {/* Compact drop zone container (only when files already exist in space) */}
        {files.length > 0 && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => inputRef.current?.click()}
            onKeyDown={handleKeyDownBrowse}
            aria-label="Upload files (drop files here or click to browse)"
            className={`
              relative flex items-center justify-between gap-2 px-4 py-2 min-h-12
              rounded-xl border border-dashed transition-colors cursor-pointer shrink-0
              ${dragging
                ? "border-[var(--accent-primary)] bg-[var(--badge-bg)]"
                : "glass-layer-2 hover:border-[var(--accent-primary)]"
              }
            `}
          >
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <UploadCloud size={16} className={dragging ? "text-[var(--accent-primary)] shrink-0" : "text-[var(--text-muted)] shrink-0"} />
              <span className="text-xs font-medium text-[var(--text-main)] truncate min-w-0">
                {dragging ? (
                  "Release to drop files"
                ) : (
                  <>
                    <span className="inline sm:hidden">Drop files or browse</span>
                    <span className="hidden sm:inline">Drop files to upload, or browse</span>
                  </>
                )}
              </span>
            </div>
            <span className="text-xs font-mono text-[var(--text-muted)] shrink-0 whitespace-nowrap">
              ≤ 500 MB
            </span>
          </div>
        )}

        {/* Real-time Upload Progress Items */}
        {uploadItems.map((item) => (
          <article
            key={item.id}
            aria-label={`Uploading ${item.name}`}
            className="glass-layer-2 flex flex-col gap-2 p-4 rounded-xl min-w-0 max-w-full overflow-hidden shrink-0"
          >
            <div className="flex items-center justify-between gap-2 min-w-0 max-w-full">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                {item.percent < 100 ? (
                  <Loader2 size={14} className="animate-spin text-[var(--accent-primary)] shrink-0" />
                ) : (
                  <FileUp size={14} className="text-[var(--accent-primary)] shrink-0" />
                )}
                <span className="text-xs font-mono font-medium text-[var(--text-main)] truncate min-w-0 flex-1">
                  {item.name}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-[var(--badge-bg)] text-[var(--badge-text)] border border-[var(--badge-border)]">
                  {item.percent}%
                </span>
                <button
                  type="button"
                  onClick={() => cancelUpload(item.id)}
                  title="Cancel upload"
                  aria-label={`Cancel upload for ${item.name}`}
                  className="p-1 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center rounded-lg text-[var(--text-muted)] hover:text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Progress Bar Track and Indicator */}
            <div className="w-full h-2 bg-[var(--input-bg)] border border-[var(--border-color)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] rounded-full transition-all duration-150 ease-out"
                style={{ width: `${item.percent}%` }}
              />
            </div>

            {/* Metrics */}
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-mono text-[var(--text-muted)]">
              <span className="truncate min-w-0">
                {item.loadedFormatted} / {item.totalFormatted}
              </span>
              <span className="font-semibold text-[var(--text-main)] shrink-0 whitespace-nowrap">
                {item.speedFormatted}
                {item.etaFormatted ? ` · ${item.etaFormatted}` : ""}
              </span>
            </div>
          </article>
        ))}

        {/* Files Display (List vs Grid) */}
        {loading ? (
          <div className="space-y-2" aria-label="Loading files">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 skeleton skeleton-shimmer rounded-xl" />
            ))}
          </div>
        ) : filteredFiles.length === 0 && uploadItems.length === 0 ? (
          files.length === 0 ? (
            /* Single unified empty-state upload dropzone */
            <div
              className={`
                text-center p-4 sm:p-5 rounded-2xl border border-dashed transition-colors
                ${dragging
                  ? "border-[var(--accent-primary)] bg-[var(--badge-bg)] ring-1 ring-[var(--accent-primary)]/40"
                  : "glass-layer-2 hover:border-[var(--accent-primary)]"
                }
              `}
            >
              <div className={`
                w-10 h-10 rounded-xl border flex items-center justify-center mx-auto mb-4 transition-colors
                ${dragging
                  ? "bg-[var(--badge-bg)] border-[var(--accent-primary)] text-[var(--accent-primary)]"
                  : "glass-layer-1 text-[var(--text-muted)]"
                }
              `}>
                <UploadCloud size={20} />
              </div>
              <p className={`text-sm font-semibold transition-colors ${dragging ? "text-[var(--accent-primary)]" : "text-[var(--text-main)]"}`}>
                {dragging ? "Release to drop files" : "Drop files to upload"}
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-2 font-mono">
                Up to 500 MB per file · Fast direct upload
              </p>
              <div className="mt-4 flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="inline-flex items-center justify-center min-h-11 sm:min-h-10 px-5 py-2 rounded-xl text-xs font-semibold bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white shadow-sm transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  Browse Files
                </button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("fileshare:open-qr"))}
                  className="inline-flex items-center justify-center gap-2 min-h-11 sm:min-h-9 px-4 py-1.5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-card-hover)] text-xs font-medium text-[var(--accent-text)] hover:text-[var(--text-main)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <QrCode size={14} aria-hidden="true" />
                  Scan QR to upload from phone
                </button>
              </div>
            </div>
          ) : (
            /* Filter/Search empty state (files exist, but none match filter) */
            <div className="glass-layer-2 text-center py-8 px-4 border-dashed rounded-2xl">
              <FolderOpen size={20} className="mx-auto text-[var(--text-muted)] mb-2" />
              <p className="text-sm font-semibold text-[var(--text-main)]">No matching files found</p>
              <p className="text-xs text-[var(--text-muted)] mt-2 font-mono">
                Try a different search word or file type filter
              </p>
              {(searchQuery || activeCategory !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setActiveCategory("all");
                  }}
                  className="glass-layer-1 mt-4 inline-flex items-center px-4 py-2 rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] text-xs font-mono transition-colors min-h-11 sm:min-h-8 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  Clear filters
                </button>
              )}
            </div>
          )
        ) : (
          <div className={`skeleton-handoff-enter ${viewLayout === "grid" ? "grid grid-cols-1 sm:grid-cols-2 gap-2 min-w-0 max-w-full" : "space-y-2 min-w-0 max-w-full"}`}>
            {filteredFiles.map((f) => (
              <FileCard key={f.fileId} file={f} slug={slug} token={token} layout={viewLayout} />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}
