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
  Menu,
  Paperclip,
  Pin,
  Plus,
  Search,
  ShieldCheck,
  Shuffle,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { HoldConfirmButton } from "@/components/ui/HoldConfirmButton";
import { LiquidFavoriteButton } from "@/components/ui/LiquidFavoriteButton";
import { Footer } from "@/components/Footer";
import { HomepageHeroShowcase } from "@/components/HomepageShowcase";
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
    wetransfer: "Sender account",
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
    capability: "Max free file size",
    fileshare: "500 MB / file",
    email: "~25 MB",
    wetransfer: "3 GB rolling cap*",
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
    fileshare: "No (standard web security)",
    email: "No",
    wetransfer: "No",
    drive: "No",
    pastebin: "No",
  },
  {
    capability: "Best suited for",
    fileshare: "Fast shared handoffs",
    email: "Formal threads",
    wetransfer: "Occasional drops",
    drive: "Long-term storage",
    pastebin: "Plain snippets",
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    step: "01",
    title: "Pick or create a link",
    body: "Enter a custom address like /s/friday-notes or click New space to get a clean three-word link in one second.",
  },
  {
    step: "02",
    title: "Write notes and attach files",
    body: "Type structured notes, checklists, or flowcharts while attaching videos, slides, PDFs, or ZIP archives up to 500 MB each.",
  },
  {
    step: "03",
    title: "Share URL or scan QR code",
    body: "Send the link to anyone or scan the workspace QR code from your phone. Add a password lock or export everything as a ZIP anytime.",
  },
] as const;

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
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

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
    () => cleanedInput || suggestedSlug || "sunny-maple-brook",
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

  useEffect(() => {
    return () => {
      activeUploadXhrRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileNavOpen]);

  // Live availability check when typing a custom workspace name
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

      if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        void handleRandomSpace();
      } else if (
        (e.key === "r" || e.key === "R") &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey &&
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
      <input
        ref={fileInputRef}
        type="file"
        onChange={handleFileInputChange}
        className="hidden"
        aria-label="Choose a file to upload into a new workspace"
      />

      {isDraggingFile && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[var(--bg-main)]/80"
        >
          <div className="hp-frame flex flex-col items-center gap-4 rounded-2xl border border-dashed border-[var(--hp-accent)] px-8 py-8 text-center">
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

      {/* Focused Sticky Navigation */}
      <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-[min(75rem,100%)] items-center justify-between gap-2 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-6">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 rounded-lg text-sm font-semibold tracking-tight text-[var(--hp-ink)] min-h-11 sm:min-h-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            >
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
              className="hidden items-center gap-5 text-sm font-medium text-[var(--hp-muted)] md:flex"
            >
              <a href="#how-it-works" className="py-2 transition-colors hover:text-[var(--hp-ink)]">
                How it works
              </a>
              <a href="#compare" className="py-2 transition-colors hover:text-[var(--hp-ink)]">
                Compare
              </a>
              <Link href="/guide" className="py-2 transition-colors hover:text-[var(--hp-ink)]">
                Guide
              </Link>
              <a href="#faq" className="py-2 transition-colors hover:text-[var(--hp-ink)]">
                FAQ
              </a>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {recentSpaces.length > 0 && (
              <button
                type="button"
                onClick={() => setIsRecentModalOpen(true)}
                aria-label={`View ${recentSpaces.length} recent workspaces`}
                title="Recent workspaces (shortcut: R)"
                className="hp-surface hidden min-[400px]:inline-flex min-h-11 sm:min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2.5 sm:px-3.5 text-xs font-medium text-[var(--hp-muted)] transition-colors hover:border-[var(--hp-border-strong)] hover:text-[var(--hp-ink)]"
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
              className="inline-flex min-h-11 sm:min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--hp-btn-primary-bg)] border border-[var(--hp-border-strong)] px-3 sm:px-4 text-sm font-medium text-[var(--hp-btn-primary-ink)] transition-colors hover:bg-[var(--hp-btn-primary-hover)] disabled:opacity-60"
            >
              {creatingRandom ? (
                <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="min-[420px]:hidden">New</span>
              <span className="hidden min-[420px]:inline">New space</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
              className="hp-surface inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--hp-ink)] transition-colors hover:bg-[var(--hp-panel-hover)] md:hidden"
            >
              {mobileNavOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <nav
            aria-label="Mobile navigation"
            className="glass-layer-3 border-t border-[var(--hp-border)] px-4 py-3 md:hidden animate-slide-down"
          >
            <ul className="m-0 flex list-none flex-col gap-1 p-0 text-sm font-medium">
              <li>
                <a
                  href="#how-it-works"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-4 text-[var(--hp-ink)] hover:bg-[var(--hp-panel-hover)]"
                >
                  How it works
                </a>
              </li>
              <li>
                <a
                  href="#compare"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-4 text-[var(--hp-ink)] hover:bg-[var(--hp-panel-hover)]"
                >
                  Compare tools
                </a>
              </li>
              <li>
                <Link
                  href="/guide"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-4 text-[var(--hp-ink)] hover:bg-[var(--hp-panel-hover)]"
                >
                  User Guide
                </Link>
              </li>
              <li>
                <a
                  href="#faq"
                  onClick={() => setMobileNavOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-4 text-[var(--hp-ink)] hover:bg-[var(--hp-panel-hover)]"
                >
                  FAQ
                </a>
              </li>
              {recentSpaces.length > 0 && (
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileNavOpen(false);
                      setIsRecentModalOpen(true);
                    }}
                    className="flex w-full min-h-11 cursor-pointer items-center justify-between rounded-xl px-4 text-left text-[var(--hp-ink)] hover:bg-[var(--hp-panel-hover)]"
                  >
                    <span>Recent spaces</span>
                    <span className="font-mono text-xs text-[var(--hp-muted)]">{recentSpaces.length}</span>
                  </button>
                </li>
              )}
            </ul>
          </nav>
        )}
      </header>

      <main className="flex-1">
        {/* 1. HERO + DIRECT WORKSPACE LAUNCHER + LIVE INTERACTIVE DEMO */}
        <section className="relative overflow-x-clip">
          <div className="mx-auto max-w-[1200px] px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16">
            <div className="mx-auto max-w-3xl text-center">
              <p className="font-mono text-xs tracking-wide text-[var(--hp-accent-ink)]">
                No sign-up · Free shared notepad + 500 MB file transfer
              </p>

              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-[var(--hp-ink)]">
                One link for shared notes and 500 MB files.
              </h1>

              <p className="mx-auto mt-4 max-w-2xl text-sm text-[var(--hp-muted)]">
                Built for quick meetings, phone-to-laptop handoffs, and study groups. Skip login walls and email size caps—open a link below to start writing or drop a file right away.
              </p>

              {/* Command + Upload Launcher */}
              <form
                id="workspace-launcher"
                onSubmit={handleHeroFormSubmit}
                className="hp-launcher mx-auto mt-6 max-w-[680px] rounded-2xl p-2"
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
                        title="Try another link name"
                        aria-label="Try another link name"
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
                        title="Choose a file up to 500 MB to share right away"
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

              {/* Status & Quick Helper Line */}
              <div
                id="workspace-launcher-status"
                role={slugError || uploadError ? "alert" : undefined}
                aria-live="polite"
                className="mx-auto mt-3 flex min-h-6 max-w-[680px] items-center justify-center gap-2 text-xs"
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
                      <code className="font-mono text-[var(--hp-ink)]">/s/{slugStatus.slug}</code> is open — creates a new space.
                    </span>
                  </>
                ) : slugStatus.state === "exists" ? (
                  <>
                    <Info className="h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                    <span className="text-[var(--hp-muted)]">
                      <code className="font-mono text-[var(--hp-ink)]">/s/{slugStatus.slug}</code> already exists — opening loads it.
                    </span>
                  </>
                ) : (
                  <p className="text-[var(--hp-faint)]">
                    Drop any file on this page to upload right away, or browse{" "}
                    <Link href="/projects" className="text-[var(--hp-muted)] underline decoration-[var(--hp-border-strong)] underline-offset-4 hover:text-[var(--hp-ink)]">
                      starter templates
                    </Link>
                    .
                  </p>
                )}
              </div>

              {quickRecentSpaces.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
                  <span className="text-[var(--hp-faint)]">Recent:</span>
                  {quickRecentSpaces.map((space) => (
                    <button
                      key={space.slug}
                      type="button"
                      onClick={() => navigateToSpace(space.slug)}
                      className="hp-surface inline-flex min-h-11 sm:min-h-8 cursor-pointer items-center gap-2 rounded-full px-3.5 py-1 font-mono text-xs text-[var(--hp-body)] transition-colors hover:border-[var(--hp-border-strong)] hover:text-[var(--hp-ink)]"
                    >
                      {space.pinned && (
                        <Pin className="h-3.5 w-3.5 shrink-0 fill-current text-[var(--hp-accent-ink)]" aria-hidden="true" />
                      )}
                      <span className="max-w-[11rem] truncate">/s/{space.slug}</span>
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

            {/* Interactive Live Preview */}
            <div className="mx-auto mt-8 max-w-[1160px]">
              <HomepageHeroShowcase
                previewSlug={effectivePreviewSlug}
                onSaveDraft={handleSaveDraft}
                onPickFile={triggerFilePicker}
                savingDraft={savingDraft}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--hp-faint)]">
                <span>Interactive demo — edit text or tick tasks above, then open it as your own live workspace.</span>
                <span className="font-mono">No login · 500 MB max per file · Auto-clears after 30 days unused</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. HOW IT WORKS */}
        <section id="how-it-works" className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mb-8 max-w-2xl space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-accent-ink)]">
                How it works
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                From blank link to shared workspace in seconds
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {HOW_IT_WORKS_STEPS.map((item) => (
                <div key={item.step} className="hp-surface rounded-2xl p-6">
                  <span className="font-mono text-xs font-semibold text-[var(--hp-accent-ink)]">
                    {item.step}
                  </span>
                  <h3 className="mt-2 text-sm font-semibold text-[var(--hp-ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-[var(--hp-muted)]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 3. HONEST CAPABILITIES & CLEAR BOUNDARIES */}
        <section className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-6 px-4 sm:px-6 lg:grid-cols-12">
            <div className="hp-surface rounded-2xl p-6 lg:col-span-7">
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                What every workspace includes
              </h2>
              <p className="mt-2 text-sm text-[var(--hp-muted)]">
                Every space pairs live note editing with file sharing so you do not need separate apps for text and attachments.
              </p>
              <ul className="mt-4 grid grid-cols-1 gap-3 text-sm text-[var(--hp-body)] sm:grid-cols-2">
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Live syncing across open browsers without refreshing</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Direct uploads up to 500 MB with live speed and ETA</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Built-in QR code modal for phone-to-laptop handoff</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Clean formatting shortcut and ZIP, PDF, HTML, or Markdown export</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Optional password lock scoped to your current browser tab</span>
                </li>
                <li className="flex items-start gap-2">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                  <span>Rename workspace addresses cleanly without breaking old links</span>
                </li>
              </ul>
            </div>

            <div className="hp-surface rounded-2xl p-6 lg:col-span-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--hp-ink)]">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                <h2>Honest privacy &amp; retention limits</h2>
              </div>
              <ul className="mt-4 space-y-2.5 text-sm text-[var(--hp-muted)]">
                <li>
                  <strong className="text-[var(--hp-body)]">Not end-to-end encrypted:</strong> Connections and passwords are protected on the server, so avoid uploading sensitive secrets that require private-key encryption.
                </li>
                <li>
                  <strong className="text-[var(--hp-body)]">Temporary by design:</strong> Inactive workspaces and attached files clean up automatically after 30 days—download or export anything important.
                </li>
                <li>
                  <strong className="text-[var(--hp-body)]">Shared link access:</strong> Anyone with an unlocked link can view and edit it; add a password lock whenever sharing privately.
                </li>
              </ul>
              <div className="mt-4 flex flex-wrap gap-4 text-xs">
                <Link href="/privacy" className="text-[var(--hp-accent-ink)] underline underline-offset-4 hover:text-[var(--hp-ink)]">
                  Privacy Notice
                </Link>
                <Link href="/guide" className="text-[var(--hp-accent-ink)] underline underline-offset-4 hover:text-[var(--hp-ink)]">
                  Full User Guide
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. COMPARISON TABLE */}
        <section id="compare" className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="mb-6 max-w-2xl space-y-2">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                Comparison
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                How FileShare compares to everyday tools
              </h2>
            </div>

            <div className="hp-surface overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[540px] border-collapse text-left text-sm">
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
              *Third-party free limits and rules vary by plan and change over time (WeTransfer free tier currently requires sender sign-in with a cumulative 3 GB rolling cap).
            </p>
          </div>
        </section>

        {/* 5. USE CASES & PRACTICAL GUIDES */}
        <section className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                Use cases
              </p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Common workflows
              </h2>
              <ul className="hp-surface m-0 mt-5 list-none divide-y divide-[var(--hp-border)] rounded-2xl p-0">
                {intentLinks.map((intent, idx) => (
                  <li key={intent.slug}>
                    <Link
                      href={`/${intent.slug}`}
                      className="group flex min-h-11 items-center justify-between gap-4 px-4 py-3.5 text-sm text-[var(--hp-body)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)]"
                    >
                      <span className="flex min-w-0 items-baseline gap-3">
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
                  className="inline-flex min-h-11 sm:min-h-8 items-center text-xs font-medium text-[var(--hp-muted)] transition-colors hover:text-[var(--hp-ink)]"
                >
                  All resources →
                </Link>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {resourceLinks.map((resource) => (
                  <Link
                    key={resource.slug}
                    href={`/resources/${resource.slug}`}
                    className="hp-surface group flex flex-col justify-between rounded-2xl p-4 transition-colors hover:border-[var(--hp-accent-border)] hover:bg-[var(--hp-panel-hover)]"
                  >
                    <span className="block font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                      {resource.category}
                    </span>
                    <span className="mt-2 flex items-start justify-between gap-3 text-sm font-medium text-[var(--hp-body)] transition-colors group-hover:text-[var(--hp-ink)]">
                      <span>{resource.title}</span>
                      <ArrowUpRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-[var(--hp-faint)] transition-colors group-hover:text-[var(--hp-accent-ink)]"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. FAQ */}
        <section id="faq" className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto grid max-w-[1200px] gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <header className="space-y-3 lg:col-span-4">
              <p className="font-mono text-xs uppercase tracking-wider text-[var(--hp-faint)]">
                FAQ
              </p>
              <h2 className="text-xl font-semibold tracking-tight text-[var(--hp-ink)]">
                Frequently asked questions
              </h2>
              <p className="text-sm text-[var(--hp-muted)]">
                Straight answers about file caps, live syncing, passwords, and mobile sharing.
              </p>
              <div className="pt-1">
                <Link
                  href="/guide"
                  className="inline-flex min-h-11 sm:min-h-8 items-center gap-2 text-sm font-medium text-[var(--hp-accent-ink)] transition-colors hover:underline"
                >
                  <span>Read the User Guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </header>

            <div className="hp-surface divide-y divide-[var(--hp-border)] rounded-2xl lg:col-span-8">
              {HOMEPAGE_FAQ.map((item) => (
                <details key={item.question} className="group px-5 sm:px-6">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-4 text-left text-sm font-medium text-[var(--hp-ink)] transition-colors hover:text-[var(--hp-accent-ink)] [&::-webkit-details-marker]:hidden">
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

        {/* 7. FINAL CTA */}
        <section className="border-t border-[var(--hp-border)] py-12 sm:py-16">
          <div className="mx-auto max-w-2xl px-4 text-center sm:px-6">
            <h2 className="text-xl sm:text-4xl font-semibold tracking-tight text-[var(--hp-ink)]">
              Open a space and start sharing.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[var(--hp-muted)]">
              Create an instant random link in one click, or pick your own workspace address above.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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
                <span>Open random link</span>
              </button>
              <button
                type="button"
                onClick={focusLauncher}
                className="hp-surface inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl px-6 text-sm font-medium text-[var(--hp-ink)] transition-colors hover:bg-[var(--hp-panel-hover)]"
              >
                <span>Name your link</span>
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
