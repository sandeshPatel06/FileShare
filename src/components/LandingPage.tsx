"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Check,
  History,
  Info,
  Loader2,
  Paperclip,
  Pin,
  Plus,
  Search,
  Shuffle,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { HoldConfirmButton } from "@/components/ui/HoldConfirmButton";
import { LiquidFavoriteButton } from "@/components/ui/LiquidFavoriteButton";
import { Footer } from "@/components/Footer";
import {
  HomepageFilesVisual,
  HomepageHandoffVisual,
  HomepageHeroShowcase,
  HomepageNotesVisual,
} from "@/components/HomepageShowcase";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useRecentSpaces, type RecentSpaceItem } from "@/hooks/useRecentSpaces";
import { generateSlug } from "@/lib/slugGenerator";
import { HOMEPAGE_FAQ } from "@/lib/homepageFaq";
import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE, slugSchema } from "@/lib/validators";
import { showToast } from "@/components/ui/Toast";

const Modal = dynamic(() => import("@/components/ui/Modal").then((m) => m.Modal), { ssr: false });

export interface LandingPageProps {
  defaultSlug: string;
  intentLinks: {
    slug: string;
    title: string;
  }[];
  resourceLinks: {
    slug: string;
    title: string;
    category: string;
  }[];
}

type SlugStatus =
  | { state: "idle" }
  | { state: "invalid"; message: string }
  | { state: "checking"; slug: string }
  | { state: "available"; slug: string }
  | { state: "exists"; slug: string };

interface ActiveUploadState {
  fileName: string;
  slug: string;
  percent: number;
  loadedLabel: string;
  totalLabel: string;
  speedLabel: string;
  etaLabel: string;
}

interface ComparisonRow {
  capability: string;
  fileshare: string;
  email: string;
  wetransfer: string;
  drive: string;
  pastebin: string;
}

const COMPARISON_ROWS: ComparisonRow[] = [
  {
    capability: "Account required",
    fileshare: "No",
    email: "Yes",
    wetransfer: "Optional",
    drive: "Yes",
    pastebin: "No",
  },
  {
    capability: "Live collaborative notes",
    fileshare: "Yes",
    email: "No",
    wetransfer: "No",
    drive: "Yes",
    pastebin: "No",
  },
  {
    capability: "Notes + files on one link",
    fileshare: "Yes",
    email: "Attachments only",
    wetransfer: "Files only",
    drive: "Separate files",
    pastebin: "Text only",
  },
  {
    capability: "Max file size",
    fileshare: "500 MB / file",
    email: "~25 MB",
    wetransfer: "2–3 GB*",
    drive: "Plan quota",
    pastebin: "None",
  },
  {
    capability: "Optional password lock",
    fileshare: "Yes",
    email: "No",
    wetransfer: "Paid / varies",
    drive: "Link settings",
    pastebin: "Yes",
  },
  {
    capability: "End-to-end encrypted",
    fileshare: "No (uses standard web security)",
    email: "No",
    wetransfer: "No",
    drive: "No",
    pastebin: "No",
  },
  {
    capability: "Best suited for",
    fileshare: "Fast shared handoffs",
    email: "Formal threads",
    wetransfer: "Large drops",
    drive: "Long-term storage",
    pastebin: "Plain snippets",
  },
];

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-\s]/g, "")
    .replace(/[\s/]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${i === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[i]}`;
}

function formatEta(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return "";
  if (seconds >= 60) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}m ${s}s left`;
  }
  return `${Math.ceil(seconds)}s left`;
}

function formatRelativeTime(timestamp: number, now: number): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString();
}

interface RecentSpacesModalProps {
  open: boolean;
  onClose: () => void;
  recentSpaces: RecentSpaceItem[];
  onNavigate: (slug: string) => void;
  onTogglePin: (slug: string) => void;
  onRemove: (slug: string) => void;
  onClear: () => void;
}

function RecentSpacesModal({
  open,
  onClose,
  recentSpaces,
  onNavigate,
  onTogglePin,
  onRemove,
  onClear,
}: RecentSpacesModalProps) {
  const [query, setQuery] = useState("");
  const [clientNow] = useState(() => Date.now());

  const sorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...recentSpaces]
      .filter((space) => (!q ? true : space.slug.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) {
          return a.pinned ? -1 : 1;
        }
        return b.lastVisited - a.lastVisited;
      });
  }, [recentSpaces, query]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Recent Workspaces (${recentSpaces.length})`}
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <HoldConfirmButton
            onConfirm={() => {
              onClear();
              setQuery("");
            }}
            label="Clear History"
            holdingLabel="Hold to clear..."
            holdMs={750}
            disabled={recentSpaces.length === 0}
            variant="danger"
          />
          <Button size="md" variant="secondary" onClick={onClose} className="font-bold">
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {recentSpaces.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] px-4 min-h-11 sm:min-h-10">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter your workspaces..."
              aria-label="Filter your workspaces"
              className="w-full bg-transparent text-sm text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
        )}

        {sorted.length === 0 ? (
          <div className="p-6 text-center text-sm text-[var(--text-muted)]">
            No matching workspaces found in this browser.
          </div>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0">
            {sorted.map((space) => (
              <li
                key={space.slug}
                className="glass-layer-2 flex items-center justify-between rounded-xl p-4 text-sm"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(space.slug);
                    }}
                    className="w-full cursor-pointer truncate text-left font-mono font-semibold text-[var(--text-main)] hover:text-[var(--accent-text)] hover:underline"
                  >
                    /s/{space.slug}
                  </button>
                  <div className="mt-1 text-xs text-[var(--text-muted)]">
                    {formatRelativeTime(space.lastVisited, clientNow)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <LiquidFavoriteButton
                    active={Boolean(space.pinned)}
                    onToggle={() => onTogglePin(space.slug)}
                    ariaLabel={space.pinned ? "Unfavorite space" : "Favorite space"}
                    title={space.pinned ? "Remove favorite" : "Favorite space"}
                  />
                  <button
                    type="button"
                    onClick={() => onRemove(space.slug)}
                    title="Remove from recent"
                    aria-label="Remove workspace from history"
                    className="flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 cursor-pointer items-center justify-center rounded-lg p-2 text-[var(--text-muted)] hover:text-[var(--status-danger-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  );
}

export function LandingPage({
  defaultSlug,
  intentLinks,
  resourceLinks,
}: LandingPageProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeUploadXhrRef = useRef<XMLHttpRequest | null>(null);
  const dragCounterRef = useRef(0);

  const { recentSpaces, removeRecentSpace, togglePin, clearRecentSpaces } =
    useRecentSpaces();

  const [slugInput, setSlugInput] = useState<string>("");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [suggestedSlug, setSuggestedSlug] = useState<string>(defaultSlug);
  const [checkedResult, setCheckedResult] = useState<{
    slug: string;
    available: boolean;
  } | null>(null);
  const [checkFailedSlug, setCheckFailedSlug] = useState<string | null>(null);
  const [creatingRandom, setCreatingRandom] = useState<boolean>(false);
  const [isOpeningCustom, setIsOpeningCustom] = useState<boolean>(false);
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);
  const [activeUpload, setActiveUpload] = useState<ActiveUploadState | null>(null);
  const [isRecentModalOpen, setIsRecentModalOpen] = useState<boolean>(false);

  const cleanedInput = useMemo(() => sanitizeSlug(slugInput), [slugInput]);

  const parsedInput = useMemo(() => {
    if (!slugInput.trim()) return null;
    return slugSchema.safeParse(cleanedInput);
  }, [slugInput, cleanedInput]);

  const validCandidate = parsedInput?.success ? parsedInput.data : null;

  const slugStatus = useMemo<SlugStatus>(() => {
    if (!slugInput.trim()) {
      return { state: "idle" };
    }
    if (!parsedInput?.success) {
      return {
        state: "invalid",
        message: "Use 3–48 lowercase letters, numbers, or hyphens.",
      };
    }
    if (checkedResult?.slug === parsedInput.data) {
      return checkedResult.available
        ? { state: "available", slug: parsedInput.data }
        : { state: "exists", slug: parsedInput.data };
    }
    if (checkFailedSlug === parsedInput.data) {
      return { state: "idle" };
    }
    return { state: "checking", slug: parsedInput.data };
  }, [slugInput, parsedInput, checkedResult, checkFailedSlug]);

  const effectivePreviewSlug = useMemo(
    () => cleanedInput || suggestedSlug || "team-notes",
    [cleanedInput, suggestedSlug]
  );

  const quickRecentSpaces = useMemo(() => {
    return [...recentSpaces]
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.lastVisited - a.lastVisited;
      })
      .slice(0, 3);
  }, [recentSpaces]);

  // Abort any in-flight homepage upload if unmounted
  useEffect(() => {
    return () => {
      activeUploadXhrRef.current?.abort();
    };
  }, []);

  // Live availability check when the user types a valid custom workspace name
  useEffect(() => {
    if (!validCandidate) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/pages/create?slug=${encodeURIComponent(validCandidate)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          if (!controller.signal.aborted) {
            setCheckFailedSlug(validCandidate);
          }
          return;
        }
        const data = (await res.json()) as { available?: boolean };
        if (controller.signal.aborted) return;
        setCheckFailedSlug(null);
        setCheckedResult({
          slug: validCandidate,
          available: Boolean(data.available),
        });
      } catch {
        if (!controller.signal.aborted) {
          setCheckFailedSlug(validCandidate);
        }
      }
    }, 240);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [validCandidate]);

  const fetchUnusedSlug = useCallback(async (prefix?: string): Promise<string> => {
    try {
      const url = prefix
        ? `/api/pages/create?new=true&prefix=${encodeURIComponent(prefix)}`
        : "/api/pages/create?new=true";
      const res = await fetch(url);
      if (res.ok) {
        const data = (await res.json()) as { slug?: string };
        if (data.slug) return data.slug;
      }
    } catch {
      // Fallback to local generator if availability check fails
    }
    return generateSlug(prefix);
  }, []);

  const createFreshWorkspace = useCallback(
    async (prefix?: string): Promise<string | null> => {
      let targetSlug =
        !prefix && slugStatus.state === "available"
          ? slugStatus.slug
          : await fetchUnusedSlug(prefix);

      let createRes = await fetch("/api/pages/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: targetSlug }),
      });

      if (createRes.status === 200) {
        // Collision: mint a fresh unique slug so we never write into an existing workspace
        targetSlug = await fetchUnusedSlug(prefix);
        createRes = await fetch("/api/pages/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: targetSlug }),
        });
      }

      if (createRes.status !== 201) {
        return null;
      }
      return targetSlug;
    },
    [slugStatus, fetchUnusedSlug]
  );

  const navigateToSpace = useCallback(
    (rawSlug: string) => {
      const cleaned = sanitizeSlug(rawSlug) || generateSlug();
      router.push(`/s/${cleaned}`);
    },
    [router]
  );

  const handleOpenCustomSpace = useCallback(() => {
    if (isOpeningCustom) return;
    const rawTrimmed = slugInput.trim();
    if (!rawTrimmed) {
      setSlugError(null);
      setIsOpeningCustom(true);
      navigateToSpace(suggestedSlug);
      return;
    }
    const parsed = slugSchema.safeParse(cleanedInput);
    if (!parsed.success) {
      setSlugError("Use 3–48 lowercase letters, numbers, or hyphens.");
      inputRef.current?.focus();
      return;
    }
    setSlugError(null);
    setIsOpeningCustom(true);
    navigateToSpace(parsed.data);
  }, [isOpeningCustom, slugInput, cleanedInput, suggestedSlug, navigateToSpace]);

  const handleHeroFormSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      handleOpenCustomSpace();
    },
    [handleOpenCustomSpace]
  );

  const handleRandomSpace = useCallback(async () => {
    if (creatingRandom) return;
    setCreatingRandom(true);
    try {
      const fresh = await fetchUnusedSlug();
      router.push(`/s/${fresh}`);
    } finally {
      setCreatingRandom(false);
    }
  }, [creatingRandom, fetchUnusedSlug, router]);

  const handleShufflePlaceholder = useCallback(() => {
    const fresh = generateSlug();
    setSuggestedSlug(fresh);
    setSlugInput(fresh);
    setSlugError(null);
    setUploadError(null);
    setCheckFailedSlug(null);
    inputRef.current?.focus();
  }, []);

  const handleSaveDraft = useCallback(
    async (content: string, prefix?: string) => {
      if (savingDraft) return;
      setSavingDraft(true);
      try {
        const targetSlug = await createFreshWorkspace(prefix);
        if (!targetSlug) {
          showToast("Could not create workspace right now", "error");
          return;
        }
        if (content.trim()) {
          const patchRes = await fetch(`/api/pages/${encodeURIComponent(targetSlug)}/content`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content }),
          });
          if (!patchRes.ok) {
            showToast("Workspace opened, but sample note could not be saved", "info");
          }
        }
        router.push(`/s/${targetSlug}`);
      } catch {
        showToast("Could not create workspace right now", "error");
      } finally {
        setSavingDraft(false);
      }
    },
    [savingDraft, createFreshWorkspace, router]
  );

  const handleCancelUpload = useCallback(() => {
    activeUploadXhrRef.current?.abort();
    activeUploadXhrRef.current = null;
    setActiveUpload(null);
    showToast("Upload cancelled", "info");
  }, []);

  const handleUploadFile = useCallback(
    async (file: File) => {
      if (activeUpload) {
        showToast("Wait for the current upload to finish", "info");
        return;
      }

      setUploadError(null);
      setSlugError(null);

      if (file.size === 0) {
        setUploadError(`"${file.name}" is empty (0 bytes). Choose a file with content.`);
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setUploadError(
          `"${file.name}" is ${formatBytes(file.size)}. Maximum size is 500 MB per file.`
        );
        return;
      }
      if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
        setUploadError(
          `Unsupported file type (${file.type}). Allowed: PDF, images, video, audio, Office docs, ZIP/TAR, TXT, CSV, MD, or JSON.`
        );
        return;
      }

      const targetSlug = await createFreshWorkspace();
      if (!targetSlug) {
        setUploadError("Could not create a workspace for this upload. Please try again.");
        return;
      }

      const startTime = Date.now();
      const totalLabel = formatBytes(file.size);
      const launcher = document.getElementById("workspace-launcher");
      if (launcher) {
        const rect = launcher.getBoundingClientRect();
        if (rect.top < 0 || rect.bottom > window.innerHeight) {
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          launcher.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
        }
      }
      setActiveUpload({
        fileName: file.name,
        slug: targetSlug,
        percent: 0,
        loadedLabel: "0 B",
        totalLabel,
        speedLabel: "Starting…",
        etaLabel: "",
      });

      const formData = new FormData();
      formData.append("file", file);

      const xhr = new XMLHttpRequest();
      activeUploadXhrRef.current = xhr;

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable) return;
        const elapsed = Math.max(0.1, (Date.now() - startTime) / 1000);
        const speed = event.loaded / elapsed;
        const remaining = Math.max(0, event.total - event.loaded);
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        setActiveUpload({
          fileName: file.name,
          slug: targetSlug,
          percent: pct,
          loadedLabel: formatBytes(event.loaded),
          totalLabel,
          speedLabel: `${formatBytes(speed)}/s`,
          etaLabel: speed > 0 ? formatEta(remaining / speed) : "",
        });
      };

      xhr.onload = () => {
        activeUploadXhrRef.current = null;
        if (xhr.status >= 200 && xhr.status < 300) {
          setActiveUpload({
            fileName: file.name,
            slug: targetSlug,
            percent: 100,
            loadedLabel: totalLabel,
            totalLabel,
            speedLabel: "Opening workspace…",
            etaLabel: "",
          });
          showToast(`Uploaded ${file.name}`, "success");
          router.push(`/s/${targetSlug}`);
        } else {
          let message = `Upload failed for ${file.name}.`;
          try {
            const payload = JSON.parse(xhr.responseText) as { error?: string };
            if (payload.error) message = payload.error;
          } catch {
            // Keep default message
          }
          setActiveUpload(null);
          setUploadError(message);
        }
      };

      xhr.onerror = () => {
        activeUploadXhrRef.current = null;
        setActiveUpload(null);
        setUploadError(`Connection error while uploading ${file.name}.`);
      };

      xhr.open("POST", `/api/pages/${encodeURIComponent(targetSlug)}/files/upload`, true);
      xhr.send(formData);
    },
    [activeUpload, createFreshWorkspace, router]
  );

  const triggerFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (file) {
        void handleUploadFile(file);
      }
    },
    [handleUploadFile]
  );

  // Full-page drag-and-drop (Wormhole / WeTransfer moment)
  const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types || !Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    dragCounterRef.current += 1;
    setIsDraggingFile(true);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    if (!e.dataTransfer.types || !Array.from(e.dataTransfer.types).includes("Files")) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragCounterRef.current -= 1;
    if (dragCounterRef.current <= 0) {
      dragCounterRef.current = 0;
      setIsDraggingFile(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsDraggingFile(false);
      const file = e.dataTransfer.files?.[0];
      if (file) {
        void handleUploadFile(file);
      }
    },
    [handleUploadFile]
  );

  const focusLauncher = useCallback(() => {
    const form = document.getElementById("workspace-launcher");
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    form?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    window.setTimeout(() => inputRef.current?.focus(), reduced ? 0 : 200);
  }, []);

  // Global keyboard shortcuts (N for new space, R for recent spaces)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement ||
        document.activeElement instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }

      if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        void handleRandomSpace();
      } else if (
        (e.key === "r" || e.key === "R") &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        recentSpaces.length > 0
      ) {
        e.preventDefault();
        setIsRecentModalOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleRandomSpace, recentSpaces.length]);

  const submitLabel =
    slugStatus.state === "available"
      ? "Create link"
      : slugStatus.state === "exists"
      ? "Open existing"
      : "Open link";

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="hp-root relative flex min-h-screen flex-col bg-[var(--hp-canvas)] text-[var(--hp-ink)] selection:bg-[var(--hp-accent-soft)] selection:text-[var(--hp-ink)]"
    >
      {/* Hidden native file input triggered by launcher Attach button or showcase dropzone */}
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Choose a file to upload into a new workspace"
      />

      {/* Full-viewport frosted drag-and-drop overlay */}
      {isDraggingFile && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-main)]/75 backdrop-blur-md"
        >
          <div className="glass-layer-3 flex flex-col items-center gap-4 rounded-2xl border-dashed border-[var(--hp-accent)] px-8 py-8 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--hp-accent-soft)] text-[var(--hp-accent-ink)]">
              <UploadCloud className="h-6 w-6" />
            </div>
            <p className="text-xl font-medium tracking-tight text-[var(--hp-ink)]">
              Drop file to create a live link
            </p>
            <p className="font-mono text-xs text-[var(--hp-muted)]">
              Up to 500 MB per file · opens straight into your workspace
            </p>
          </div>
        </div>
      )}

      {/* Minimal sticky glass navbar (64px on 8px grid) */}
      <header className="glass-layer-1 sticky top-0 z-40 h-16 border-b border-[var(--hp-border)]">
      {/* Header inner container tuned to fit cleanly down to 320px with zero button clipping */}
        <div className="mx-auto flex h-full max-w-[min(75rem,100%)] items-center justify-between gap-1.5 min-[360px]:gap-2 px-3 min-[360px]:px-4 sm:px-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-1.5 min-[360px]:gap-2 rounded-lg text-sm font-semibold tracking-tight text-[var(--hp-ink)] min-h-11 sm:min-h-10"
          >
            {/* Crops pale edge baked into logo.png without modifying the source asset */}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg">
              <picture className="h-full w-full">
                <source srcSet="/logo.webp" type="image/webp" />
                <img
                  src="/logo.png"
                  alt=""
                  width={32}
                  height={32}
                  className="h-full w-full scale-[1.35] object-cover"
                />
              </picture>
            </span>
            <span>FileShare</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-sm font-medium text-[var(--hp-muted)] md:flex"
          >
            <a href="#features" className="transition-colors hover:text-[var(--hp-ink)]">
              Features
            </a>
            <a href="#compare" className="transition-colors hover:text-[var(--hp-ink)]">
              Compare
            </a>
            <Link href="/guide" className="transition-colors hover:text-[var(--hp-ink)]">
              Guide
            </Link>
            <a href="#faq" className="transition-colors hover:text-[var(--hp-ink)]">
              FAQ
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-2">
            {recentSpaces.length > 0 && (
              <button
                type="button"
                onClick={() => setIsRecentModalOpen(true)}
                aria-label={`View ${recentSpaces.length} recent workspaces`}
                title="Recent workspaces (shortcut: R)"
                className="glass-layer-1 inline-flex min-h-11 min-w-11 sm:min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 min-[360px]:px-2.5 sm:px-4 text-xs font-medium text-[var(--hp-muted)] transition-colors hover:border-[var(--hp-border-strong)] hover:text-[var(--hp-ink)]"
              >
                <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Recent</span>
                <span className="font-mono text-xs text-[var(--hp-ink)] tabular-nums">
                  {recentSpaces.length}
                </span>
              </button>
            )}

            <ThemeToggle variant="surface" />

            <button
              type="button"
              disabled={creatingRandom}
              onClick={() => void handleRandomSpace()}
              title="Open a fresh random workspace (shortcut: N)"
              className="inline-flex min-h-11 sm:min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--hp-btn-primary-bg)] border border-[var(--hp-border-strong)] px-2.5 min-[360px]:px-3 sm:px-4 text-sm font-medium text-[var(--hp-btn-primary-ink)] transition-colors hover:bg-[var(--hp-btn-primary-hover)] disabled:opacity-60"
            >
              {creatingRandom ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="min-[420px]:hidden">New</span>
              <span className="hidden min-[420px]:inline">New space</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ── HERO: Clear typographic hierarchy + floating glass launcher + monumental live workspace ── */}
        <section className="relative overflow-x-clip">
          <div className="relative mx-auto max-w-[1200px] px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-4xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Live notes and 500 MB files.{" "}
                <span className="text-[var(--hp-muted)]">
                  Shared with one link.
                </span>
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-sm text-[var(--hp-muted)]">
                Open a page in seconds to write together, drop files up to 500 MB each, and scan a QR code on your phone—no sign-up or email.
              </p>

              {/* Unified Command + Drop Launcher Bar (Layer 2 Floating Glass) */}
              <form
                id="workspace-launcher"
                onSubmit={handleHeroFormSubmit}
                className="hp-launcher mx-auto mt-8 max-w-[680px] rounded-2xl p-2"
              >
                {activeUpload ? (
                  <div className="flex items-center gap-4 px-4 py-2 text-left">
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-[var(--hp-ink)]">
                          Uploading {activeUpload.fileName}
                        </span>
                        <span className="shrink-0 font-mono text-xs font-medium text-[var(--hp-accent-ink)] tabular-nums">
                          {activeUpload.percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--hp-panel-inset)]">
                        <div
                          className="h-full rounded-full bg-[var(--hp-accent)] transition-[width] duration-150"
                          style={{ width: `${activeUpload.percent}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 font-mono text-xs text-[var(--hp-faint)] tabular-nums">
                        <span>
                          {activeUpload.loadedLabel} / {activeUpload.totalLabel} · {activeUpload.speedLabel}
                        </span>
                        <span>{activeUpload.etaLabel}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelUpload}
                      aria-label="Cancel upload"
                      className="flex min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--hp-border)] text-[var(--hp-muted)] transition-colors hover:border-[var(--hp-border-strong)] hover:text-[var(--hp-ink)]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <div className="flex min-h-12 flex-1 items-center rounded-xl bg-[var(--hp-panel-inset)] px-4 sm:bg-transparent">
                      <span
                        className="shrink-0 select-none pr-2 font-mono text-sm text-[var(--hp-faint)]"
                        aria-hidden="true"
                      >
                        /s/
                      </span>
                      <input
                        ref={inputRef}
                        type="text"
                        value={slugInput}
                        onChange={(e) => {
                          setSlugInput(e.target.value);
                          setSlugError(null);
                          setUploadError(null);
                          setCheckFailedSlug(null);
                        }}
                        placeholder={suggestedSlug}
                        aria-label="Name your workspace link"
                        aria-invalid={Boolean(slugError || slugStatus.state === "invalid")}
                        aria-describedby="workspace-launcher-status"
                        className="w-full min-w-0 bg-transparent font-mono text-sm text-[var(--hp-ink)] placeholder:text-[var(--hp-faint)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleShufflePlaceholder}
                        title="Generate another random name"
                        aria-label="Generate another random name"
                        className="flex min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[var(--hp-faint)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)]"
                      >
                        <Shuffle className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="hidden h-6 w-px bg-[var(--hp-border)] sm:inline-block" aria-hidden="true" />

                      <button
                        type="button"
                        onClick={triggerFilePicker}
                        title="Choose a file up to 500 MB to share immediately"
                        className="inline-flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--hp-border-strong)] bg-[var(--hp-panel-inset)] px-4 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:bg-[var(--hp-panel-hover)] sm:border-transparent sm:bg-transparent sm:text-[var(--hp-muted)] sm:hover:border-[var(--hp-border)] sm:flex-initial focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                      >
                        <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Attach file</span>
                      </button>

                      <Button
                        type="submit"
                        variant="custom"
                        size="lg"
                        loading={isOpeningCustom}
                        magnetic
                        iconRight={<ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />}
                        className="flex-1 bg-[var(--hp-btn-primary-bg)] text-[var(--hp-btn-primary-ink)] font-medium hover:bg-[var(--hp-btn-primary-hover)] sm:flex-initial focus-visible:ring-[var(--hp-accent)]"
                      >
                        <span>{submitLabel}</span>
                      </Button>
                    </div>
                  </div>
                )}
              </form>

              {/* Single quiet live status / feedback line */}
              <div
                id="workspace-launcher-status"
                role={slugError || uploadError ? "alert" : undefined}
                aria-live="polite"
                className="mx-auto mt-4 flex min-h-6 max-w-[680px] items-center justify-center gap-2 text-xs"
              >
                {uploadError ? (
                  <>
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--hp-danger-ink)]" aria-hidden="true" />
                    <span className="text-[var(--hp-danger-ink)]">{uploadError}</span>
                  </>
                ) : slugError ? (
                  <>
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--hp-danger-ink)]" aria-hidden="true" />
                    <span className="text-[var(--hp-danger-ink)]">{slugError}</span>
                  </>
                ) : slugStatus.state === "invalid" ? (
                  <>
                    <AlertCircle className="h-4 w-4 shrink-0 text-[var(--hp-muted)]" aria-hidden="true" />
                    <span className="text-[var(--hp-muted)]">{slugStatus.message}</span>
                  </>
                ) : slugStatus.state === "checking" ? (
                  <>
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--hp-muted)]" aria-hidden="true" />
                    <span className="text-[var(--hp-muted)]">
                      Checking <code className="font-mono text-[var(--hp-ink)]">/s/{slugStatus.slug}</code>…
                    </span>
                  </>
                ) : slugStatus.state === "available" ? (
                  <>
                    <Check className="h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                    <span className="text-[var(--hp-muted)]">
                      <code className="font-mono text-[var(--hp-ink)]">/s/{slugStatus.slug}</code> is open — creates a fresh workspace.
                    </span>
                  </>
                ) : slugStatus.state === "exists" ? (
                  <>
                    <Info className="h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                    <span className="text-[var(--hp-muted)]">
                      <code className="font-mono text-[var(--hp-ink)]">/s/{slugStatus.slug}</code> exists — opening loads it.
                    </span>
                  </>
                ) : (
                  <p className="text-[var(--hp-faint)]">
                    Drop a file anywhere to upload immediately, or press{" "}
                    <kbd className="hp-kbd mx-1 hidden sm:inline-flex">N</kbd>
                    <span className="sm:hidden">New</span> for a random link ·{" "}
                    <Link href="/projects" className="text-[var(--hp-muted)] underline decoration-[var(--hp-border-strong)] underline-offset-4 hover:text-[var(--hp-ink)]">
                      Templates
                    </Link>
                  </p>
                )}
              </div>

              {/* Returning user quick resume */}
              {quickRecentSpaces.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="text-[var(--hp-faint)]">Jump back in:</span>
                  {quickRecentSpaces.map((space) => (
                    <button
                      key={space.slug}
                      type="button"
                      onClick={() => navigateToSpace(space.slug)}
                      className="glass-layer-1 inline-flex min-h-11 sm:min-h-8 cursor-pointer items-center gap-2 rounded-full px-4 py-1 font-mono text-xs text-[var(--hp-body)] transition-colors hover:border-[var(--hp-border-strong)] hover:text-[var(--hp-ink)]"
                    >
                      {space.pinned && (
                        <Pin className="h-3.5 w-3.5 shrink-0 fill-current text-[var(--hp-accent-ink)]" aria-hidden="true" />
                      )}
                      <span className="max-w-[10rem] truncate">/s/{space.slug}</span>
                    </button>
                  ))}
                  {recentSpaces.length > 3 && (
                    <button
                      type="button"
                      onClick={() => setIsRecentModalOpen(true)}
                      className="inline-flex min-h-11 sm:min-h-8 cursor-pointer items-center rounded-lg px-3 text-xs text-[var(--hp-muted)] hover:text-[var(--hp-ink)]"
                    >
                      +{recentSpaces.length - 3} more
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Monumental Live Interactive Product Frame */}
            <div className="mx-auto mt-10 max-w-[1160px]">
              <HomepageHeroShowcase
                previewSlug={effectivePreviewSlug}
                onSaveDraft={handleSaveDraft}
                onPickFile={triggerFilePicker}
                savingDraft={savingDraft}
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-[var(--hp-faint)]">
                <span>Live interactive sample — edit text, toggle tasks, or drop a real file above.</span>
                <span className="font-mono">HTTPS · Optional password · 30-day inactive cleanup</span>
              </div>
            </div>
          </div>
        </section>

        {/* ── SPEC STRIP: Layer 1 Glass Metric Strip on 8px Grid ── */}
        <section className="glass-layer-1 border-x-0">
          <div className="mx-auto grid max-w-[min(75rem,100%)] grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-4">
            {[
              { value: "0", label: "Accounts required", note: "Open a link and start immediately" },
              { value: "500 MB", label: "Max per file", note: "Videos, PDFs, ZIPs, docs & images" },
              { value: "Live", label: "Real-time sync", note: "Updates across open browser tabs" },
              { value: "30 days", label: "Inactive cleanup", note: "Export anything you need to keep" },
            ].map((stat, idx) => (
              <div
                key={stat.label}
                className={`p-5 sm:p-6 md:p-8 min-w-0 border-[var(--hp-border)] ${
                  idx > 0 ? "border-t" : ""
                } ${idx < 2 ? "min-[380px]:border-t-0" : ""} ${
                  idx % 2 === 1 ? "min-[380px]:border-l" : ""
                } ${idx > 0 ? "md:border-t-0 md:border-l" : ""}`}
              >
                <p className="text-4xl font-semibold tracking-tight text-[var(--hp-ink)] tabular-nums">
                  {stat.value}
                </p>
                <p className="mt-2 font-mono text-xs uppercase tracking-wider text-[var(--hp-muted)]">
                  {stat.label}
                </p>
                <p className="mt-1 text-xs text-[var(--hp-faint)]">
                  {stat.note}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* ── FEATURES: Three distinct editorial chapters ── */}
        <section id="features" className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Chapter 1: Notes & Diagrams */}
          <div className="grid items-center gap-8 border-b border-[var(--hp-border)] py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="space-y-4 lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-accent-ink)]">
                01 · Notes &amp; diagrams
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Structured writing.{" "}
                <span className="text-[var(--hp-muted)]">
                  Without inviting a team.
                </span>
              </h2>
              <p className="text-sm text-[var(--hp-muted)]">
                Capture agendas, checklists, tables, code blocks, and Mermaid flowcharts in plain Markdown. Connected tabs update automatically, and you can clean formatting in one shortcut.
              </p>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm">
                <Link
                  href="/shared-online-notepad"
                  className="inline-flex items-center gap-2 font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)]"
                >
                  <span>Shared notepad guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <span className="hidden items-center gap-2 text-xs text-[var(--hp-faint)] sm:inline-flex">
                  <kbd className="hp-kbd">Ctrl</kbd>
                  <kbd className="hp-kbd">Shift</kbd>
                  <kbd className="hp-kbd">F</kbd>
                  <span>format note</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <HomepageNotesVisual />
            </div>
          </div>

          {/* Chapter 2: Files beside Context */}
          <div className="grid items-center gap-8 border-b border-[var(--hp-border)] py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="order-2 lg:order-1 lg:col-span-7">
              <HomepageFilesVisual />
            </div>

            <div className="order-1 space-y-4 lg:order-2 lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-accent-ink)]">
                02 · 500 MB file vault
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Send big files{" "}
                <span className="text-[var(--hp-muted)]">
                  with their instructions.
                </span>
              </h2>
              <p className="text-sm text-[var(--hp-muted)]">
                Keep videos, slide decks, PDFs, images, and ZIP archives right beside the note that explains them. Uploads stream with live progress, speed, and ETA—no email attachment caps.
              </p>
              <div className="pt-2">
                <Link
                  href="/share-large-files"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)]"
                >
                  <span>File limits &amp; supported formats</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          {/* Chapter 3: Laptop to Phone Handoff */}
          <div className="py-12 lg:py-16">
            <div className="mb-12 grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="space-y-4 lg:col-span-7">
                <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-accent-ink)]">
                  03 · Cross-device handoff
                </p>
                <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                  Move from phone to laptop.{" "}
                  <span className="text-[var(--hp-muted)]">
                    No cable, no app install.
                  </span>
                </h2>
              </div>
              <div className="space-y-4 lg:col-span-5">
                <p className="text-sm text-[var(--hp-muted)]">
                  Upload from one browser and open the same link later on another device—or scan the toolbar QR code when both screens are right next to each other.
                </p>
                <Link
                  href="/phone-to-pc-transfer"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)]"
                >
                  <span>Phone-to-PC transfer guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <HomepageHandoffVisual />

            {/* 3-column glass sub-features strip */}
            <div className="glass-layer-1 mt-12 grid grid-cols-1 divide-y divide-[var(--hp-border)] rounded-2xl md:grid-cols-3 md:divide-x md:divide-y-0">
              <div className="p-6">
                <h3 className="text-sm font-semibold text-[var(--hp-ink)]">
                  Optional password lock
                </h3>
                <p className="mt-2 text-sm text-[var(--hp-muted)]">
                  Keep spaces open for quick teamwork, or lock any link with a password from the top toolbar.
                </p>
              </div>
              <div className="p-6">
                <h3 className="text-sm font-semibold text-[var(--hp-ink)]">
                  Rename without broken links
                </h3>
                <p className="mt-2 text-sm text-[var(--hp-muted)]">
                  Pick a cleaner URL anytime. Old workspace links automatically redirect to the new slug.
                </p>
              </div>
              <div className="p-6">
                <h3 className="text-sm font-semibold text-[var(--hp-ink)]">
                  Export everything anytime
                </h3>
                <p className="mt-2 text-sm text-[var(--hp-muted)]">
                  Save notes as Markdown, HTML, or print-ready PDF, and bundle uploaded files into a single ZIP.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── COMPARISON: Floating glass table ── */}
        <section id="compare" className="border-t border-[var(--hp-border)] py-12 lg:py-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mb-8 max-w-2xl space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                Honest comparison
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Where FileShare fits{" "}
                <span className="text-[var(--hp-muted)]">
                  beside the tools you already use.
                </span>
              </h2>
            </div>

            <div className="glass-layer-2 overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--hp-border-strong)]">
                    <th className="px-3 py-3 sm:p-4 font-mono text-xs font-medium uppercase tracking-wider text-[var(--hp-faint)]">
                      Capability
                    </th>
                    <th className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-ink)]">
                      <span className="inline-flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[var(--hp-accent)]" aria-hidden="true" />
                        FileShare
                      </span>
                    </th>
                    <th className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-muted)]">Email</th>
                    <th className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-muted)]">WeTransfer</th>
                    <th className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-muted)]">Google Drive</th>
                    <th className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-muted)]">Pastebin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hp-border)]">
                  {COMPARISON_ROWS.map((row) => (
                    <tr
                      key={row.capability}
                      className="transition-colors hover:bg-[var(--hp-panel-hover)]"
                    >
                      <td className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-body)]">
                        {row.capability}
                      </td>
                      <td className="px-3 py-3 sm:p-4 font-medium text-[var(--hp-ink)]">
                        {row.fileshare}
                      </td>
                      <td className="px-3 py-3 sm:p-4 text-[var(--hp-muted)]">{row.email}</td>
                      <td className="px-3 py-3 sm:p-4 text-[var(--hp-muted)]">{row.wetransfer}</td>
                      <td className="px-3 py-3 sm:p-4 text-[var(--hp-muted)]">{row.drive}</td>
                      <td className="px-3 py-3 sm:p-4 text-[var(--hp-muted)]">{row.pastebin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-xs text-[var(--hp-faint)]">
              *Third-party limits vary by plan and change over time. FileShare transfers use HTTPS and optional passwords, but spaces are not end-to-end encrypted and inactive spaces may clear after 30 days—avoid uploading confidential secrets or using links as permanent backup.
            </p>
          </div>
        </section>

        {/* ── WORKFLOWS & GUIDES ── */}
        <section className="border-t border-[var(--hp-border)] py-12 lg:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-12 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                Workflows
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Explore common use cases
              </h2>
              <ul className="glass-layer-1 m-0 mt-6 list-none divide-y divide-[var(--hp-border)] rounded-2xl p-0">
                {intentLinks.map((intent, idx) => (
                  <li key={intent.slug}>
                    <Link
                      href={`/${intent.slug}`}
                      className="group flex items-center justify-between gap-4 px-4 py-4 text-sm text-[var(--hp-body)] transition-colors hover:text-[var(--hp-ink)]"
                    >
                      <span className="flex min-w-0 items-baseline gap-4">
                        <span className="font-mono text-xs text-[var(--hp-faint)] tabular-nums">
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="truncate sm:whitespace-normal">{intent.title}</span>
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[var(--hp-faint)] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--hp-accent-ink)]"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                    Resources
                  </p>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                    Practical guides
                  </h2>
                </div>
                <Link
                  href="/resources"
                  className="text-xs font-medium text-[var(--hp-muted)] transition-colors hover:text-[var(--hp-ink)]"
                >
                  All resources →
                </Link>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {resourceLinks.map((resource) => (
                  <Link
                    key={resource.slug}
                    href={`/resources/${resource.slug}`}
                    className="glass-panel-interactive group rounded-2xl p-4 transition-colors"
                  >
                    <span className="block font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                      {resource.category}
                    </span>
                    <span className="mt-2 flex items-start justify-between gap-4 text-sm font-medium text-[var(--hp-body)] transition-colors group-hover:text-[var(--hp-ink)]">
                      <span>{resource.title}</span>
                      <ArrowUpRight
                        className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-faint)] transition-colors group-hover:text-[var(--hp-accent-ink)]"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section id="faq" className="border-t border-[var(--hp-border)] py-12 lg:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <header className="space-y-4 lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                FAQ
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Common questions
              </h2>
              <p className="text-sm text-[var(--hp-muted)]">
                Straight answers about limits, live syncing, passwords, and mobile sharing.
              </p>
              <div className="pt-2">
                <Link
                  href="/guide"
                  className="inline-flex items-center gap-2 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)]"
                >
                  <span>Full User Guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </header>

            <div className="glass-layer-2 divide-y divide-[var(--hp-border)] rounded-2xl lg:col-span-8">
              {HOMEPAGE_FAQ.map((item) => (
                <details key={item.question} className="group px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)] [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <Plus
                      className="h-4 w-4 shrink-0 text-[var(--hp-faint)] transition-transform duration-200 group-open:rotate-45 group-open:text-[var(--hp-ink)] motion-reduce:transition-none"
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="pb-4 pr-8 text-sm text-[var(--hp-muted)]">
                    {item.answer}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── CLOSING CTA ── */}
        <section className="relative overflow-x-clip border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="relative mx-auto max-w-2xl px-4 text-center sm:px-6">
            <h2 className="text-4xl font-semibold tracking-tight text-[var(--hp-ink)]">
              Ready when you are.{" "}
              <span className="text-[var(--hp-muted)]">Start with a link.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm text-[var(--hp-muted)]">
              Open a blank workspace in one click, or attach a file up to 500 MB straight from your computer.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                disabled={creatingRandom}
                onClick={() => void handleRandomSpace()}
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--hp-btn-primary-bg)] px-6 text-sm font-medium text-[var(--hp-btn-primary-ink)] transition-colors hover:bg-[var(--hp-btn-primary-hover)] disabled:opacity-60"
              >
                {creatingRandom ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                )}
                <span>Open random workspace</span>
              </button>
              <button
                type="button"
                onClick={focusLauncher}
                className="glass-layer-1 inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:bg-[var(--hp-panel-hover)]"
              >
                <span>Name your own link</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {isRecentModalOpen && (
        <RecentSpacesModal
          open={isRecentModalOpen}
          onClose={() => setIsRecentModalOpen(false)}
          recentSpaces={recentSpaces}
          onNavigate={navigateToSpace}
          onTogglePin={togglePin}
          onRemove={removeRecentSpace}
          onClear={clearRecentSpaces}
        />
      )}
    </div>
  );
}
