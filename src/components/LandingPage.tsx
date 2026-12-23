"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  FileText,
  FolderOpen,
  History,
  Info,
  Loader2,
  LockKeyhole,
  Pin,
  Plus,
  Search,
  Shuffle,
  Smartphone,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/Footer";
import { HomepageWorkspacePreview } from "@/components/HomepageWorkspacePreview";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useRecentSpaces, type RecentSpaceItem } from "@/hooks/useRecentSpaces";
import { generateSlug } from "@/lib/slugGenerator";
import { HOMEPAGE_FAQ } from "@/lib/homepageFaq";
import { slugSchema } from "@/lib/validators";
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
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
            disabled={recentSpaces.length === 0}
            onClick={() => {
              onClear();
              setQuery("");
            }}
          >
            Clear History
          </Button>
          <Button size="sm" variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {recentSpaces.length > 0 && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2">
            <Search className="h-4 w-4 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter your workspaces..."
              aria-label="Filter your workspaces"
              className="w-full bg-transparent text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
        )}

        {sorted.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            No matching workspaces found in this browser.
          </div>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1 list-none p-0 m-0">
            {sorted.map((space) => (
              <li
                key={space.slug}
                className="flex items-center justify-between rounded-xl border border-[var(--border-color)] bg-[var(--bg-card)] p-2.5 text-xs"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(space.slug);
                    }}
                    className="w-full truncate text-left font-mono font-semibold text-[var(--text-main)] hover:text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    /s/{space.slug}
                  </button>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(space.lastVisited, clientNow)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onTogglePin(space.slug)}
                    title={space.pinned ? "Unpin space" : "Pin space"}
                    aria-label={space.pinned ? "Unpin space" : "Pin space"}
                    className={`flex min-h-[32px] min-w-[32px] items-center justify-center rounded p-1 transition-colors cursor-pointer ${
                      space.pinned
                        ? "text-[var(--accent-text)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    }`}
                  >
                    <Pin className={`h-3.5 w-3.5 ${space.pinned ? "fill-current" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(space.slug)}
                    title="Remove from recent"
                    aria-label="Remove workspace from history"
                    className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-danger-text)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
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

  const { recentSpaces, removeRecentSpace, togglePin, clearRecentSpaces } =
    useRecentSpaces();

  const [slugInput, setSlugInput] = useState<string>("");
  const [slugError, setSlugError] = useState<string | null>(null);
  const [suggestedSlug, setSuggestedSlug] = useState<string>(defaultSlug);
  const [checkedResult, setCheckedResult] = useState<{
    slug: string;
    available: boolean;
  } | null>(null);
  const [checkFailedSlug, setCheckFailedSlug] = useState<string | null>(null);
  const [creatingRandom, setCreatingRandom] = useState<boolean>(false);
  const [launchingDraft, setLaunchingDraft] = useState<boolean>(false);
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

  const effectivePreviewSlug = useMemo(() => {
    return cleanedInput || suggestedSlug || "team-notes";
  }, [cleanedInput, suggestedSlug]);

  const quickRecentSpaces = useMemo(() => {
    return [...recentSpaces]
      .sort((a, b) => {
        if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
        return b.lastVisited - a.lastVisited;
      })
      .slice(0, 3);
  }, [recentSpaces]);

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
    }, 250);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [validCandidate]);

  const navigateToSpace = useCallback(
    (rawSlug: string) => {
      const cleaned = sanitizeSlug(rawSlug) || generateSlug();
      router.push(`/s/${cleaned}`);
    },
    [router]
  );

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
      // Fall back to local generator if network check fails
    }
    return generateSlug(prefix);
  }, []);

  const handleOpenCustomSpace = useCallback(() => {
    const rawTrimmed = slugInput.trim();
    if (!rawTrimmed) {
      setSlugError(null);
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
    navigateToSpace(parsed.data);
  }, [slugInput, cleanedInput, suggestedSlug, navigateToSpace]);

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
    setCheckFailedSlug(null);
    inputRef.current?.focus();
  }, []);

  const handleLaunchWithContent = useCallback(
    async (content: string, prefix?: string) => {
      if (launchingDraft) return;
      setLaunchingDraft(true);

      try {
        let targetSlug =
          slugStatus.state === "available"
            ? slugStatus.slug
            : await fetchUnusedSlug(prefix);

        let createRes = await fetch("/api/pages/create", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: targetSlug }),
        });

        if (createRes.status === 200) {
          // Collision: mint a fresh unique slug rather than touching existing content
          targetSlug = await fetchUnusedSlug(prefix);
          createRes = await fetch("/api/pages/create", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ slug: targetSlug }),
          });
        }

        if (!createRes.ok) {
          showToast("Could not create workspace right now", "error");
          return;
        }

        if (createRes.status === 201 && content.trim()) {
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
        setLaunchingDraft(false);
      }
    },
    [launchingDraft, slugStatus, fetchUnusedSlug, router]
  );

  const focusLauncherInput = useCallback(() => {
    const form = document.getElementById("workspace-launcher");
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    form?.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "center",
    });
    window.setTimeout(() => inputRef.current?.focus(), prefersReducedMotion ? 0 : 200);
  }, []);

  // Global keyboard shortcuts (N for new space, R for recent spaces)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleRandomSpace, recentSpaces.length]);

  const submitLabel =
    slugStatus.state === "available"
      ? "Create link"
      : slugStatus.state === "exists"
      ? "Open existing"
      : "Open link";

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col selection:bg-[var(--badge-bg)] selection:text-[var(--accent-text)]">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--header-bg)]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-bold tracking-tight text-[var(--text-main)] shrink-0"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]">
              <picture>
                <source srcSet="/logo.webp" type="image/webp" />
                <img
                  src="/logo.png"
                  alt=""
                  width={28}
                  height={28}
                  className="h-full w-full object-cover"
                />
              </picture>
            </span>
            <span className="text-[15px] font-bold">FileShare</span>
          </Link>

          <nav
            aria-label="Main Navigation"
            className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[var(--text-muted)]"
          >
            <a href="#how-it-works" className="py-1 hover:text-[var(--text-main)] transition-colors">
              How it works
            </a>
            <a href="#capabilities" className="py-1 hover:text-[var(--text-main)] transition-colors">
              Features
            </a>
            <Link href="/guide" className="py-1 hover:text-[var(--text-main)] transition-colors">
              User Guide
            </Link>
            <a href="#faq" className="py-1 hover:text-[var(--text-main)] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {recentSpaces.length > 0 && (
              <button
                type="button"
                onClick={() => setIsRecentModalOpen(true)}
                aria-label={`View ${recentSpaces.length} recent workspaces`}
                title="Recent workspaces (shortcut: R)"
                className="inline-flex h-10 sm:h-9 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer"
              >
                <History className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                <span className="hidden sm:inline">Recent</span>
                <span className="rounded bg-[var(--badge-bg)] px-1.5 py-0.2 font-mono text-[11px] font-semibold text-[var(--accent-text)]">
                  {recentSpaces.length}
                </span>
              </button>
            )}

            <ThemeToggle variant="surface" />

            <Button
              variant="primary"
              size="sm"
              loading={creatingRandom}
              icon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => void handleRandomSpace()}
              title="Open a fresh workspace (shortcut: N)"
              className="!h-10 sm:!h-9 !min-h-0 !rounded-lg !px-2.5 sm:!px-3.5 !text-xs !font-semibold"
            >
              <span className="min-[380px]:hidden">New</span>
              <span className="hidden min-[380px]:inline">New space</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero: Action on left, faithful product workspace on right */}
        <section className="mx-auto w-full max-w-6xl px-4 pt-8 pb-12 sm:px-6 sm:pt-12 sm:pb-16 lg:pt-16 lg:pb-20">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              <h1 className="text-[2rem] sm:text-[2.5rem] lg:text-[2.75rem] font-bold tracking-[-0.03em] leading-[1.08] text-[var(--text-main)]">
                One link for live notes and 500 MB files.
              </h1>

              <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-[var(--text-muted)]">
                Open a shared page in seconds. Write notes together, attach files up to 500 MB each, and scan a QR code to pick them up on your phone—no account needed.
              </p>

              {/* Workspace Launcher */}
              <form
                id="workspace-launcher"
                onSubmit={handleHeroFormSubmit}
                className="mt-6 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-1.5 shadow-xs focus-within:border-[var(--accent-primary)] transition-colors"
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                  <div className="flex min-h-[44px] flex-1 items-center rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 sm:border-transparent">
                    <span
                      className="shrink-0 pr-1 font-mono text-xs text-[var(--text-muted)] select-none"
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
                        setCheckFailedSlug(null);
                      }}
                      placeholder={suggestedSlug}
                      aria-label="Workspace link name"
                      aria-invalid={Boolean(slugError || slugStatus.state === "invalid")}
                      aria-describedby="workspace-slug-feedback"
                      className="w-full min-w-0 bg-transparent font-mono text-xs sm:text-[13px] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleShufflePlaceholder}
                      title="Suggest another random name"
                      aria-label="Suggest another random name"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)] transition-colors cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    size="md"
                    className="!min-h-[44px] !rounded-lg !px-4 !text-xs !font-semibold shrink-0"
                    iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    {submitLabel}
                  </Button>
                </div>
              </form>

              {/* Live status & validation feedback */}
              <div
                id="workspace-slug-feedback"
                role={slugError ? "alert" : undefined}
                aria-live="polite"
                className="mt-2.5 flex min-h-[20px] items-start gap-1.5 text-xs"
              >
                {slugError ? (
                  <>
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-danger-text)]" aria-hidden="true" />
                    <span className="text-[var(--status-danger-text)]">{slugError}</span>
                  </>
                ) : slugStatus.state === "invalid" ? (
                  <>
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="text-[var(--text-muted)]">{slugStatus.message}</span>
                  </>
                ) : slugStatus.state === "checking" ? (
                  <>
                    <Loader2 className="mt-0.5 h-3.5 w-3.5 shrink-0 animate-spin text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="text-[var(--text-muted)]">
                      Checking <code className="font-mono">/s/{slugStatus.slug}</code>...
                    </span>
                  </>
                ) : slugStatus.state === "available" ? (
                  <>
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success-text)]" aria-hidden="true" />
                    <span className="text-[var(--text-muted)]">
                      <code className="font-mono text-[var(--text-main)]">/s/{slugStatus.slug}</code> is available — opens a fresh space.
                    </span>
                  </>
                ) : slugStatus.state === "exists" ? (
                  <>
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                    <span className="text-[var(--text-muted)]">
                      <code className="font-mono text-[var(--text-main)]">/s/{slugStatus.slug}</code> already exists — opening loads that space.
                    </span>
                  </>
                ) : (
                  <span className="text-[var(--text-muted)]">
                    Leave blank for a random link, or type your own name.
                  </span>
                )}
              </div>

              {/* Quick secondary actions */}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
                <button
                  type="button"
                  disabled={creatingRandom}
                  onClick={() => void handleRandomSpace()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 font-semibold text-[var(--accent-text)] hover:underline cursor-pointer disabled:opacity-60"
                >
                  <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{creatingRandom ? "Creating link..." : "Get a fresh random link"}</span>
                </button>
                <span className="text-[var(--border-color)] select-none" aria-hidden="true">
                  ·
                </span>
                <Link
                  href="/projects"
                  className="inline-flex min-h-[36px] items-center text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
                >
                  Starter templates
                </Link>
              </div>

              {/* Returning user quick resume */}
              {quickRecentSpaces.length > 0 && (
                <div className="mt-5 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--text-main)]">
                      Recent on this browser
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsRecentModalOpen(true)}
                      className="text-[11px] font-medium text-[var(--accent-text)] hover:underline cursor-pointer"
                    >
                      View all ({recentSpaces.length})
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {quickRecentSpaces.map((space) => (
                      <button
                        key={space.slug}
                        type="button"
                        onClick={() => navigateToSpace(space.slug)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] px-2.5 py-1 font-mono text-xs text-[var(--text-main)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-text)] transition-colors cursor-pointer max-w-full"
                      >
                        {space.pinned && (
                          <Pin className="h-3 w-3 shrink-0 text-[var(--accent-text)] fill-current" aria-hidden="true" />
                        )}
                        <span className="truncate max-w-[180px]">/s/{space.slug}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Plain baseline facts */}
              <p className="mt-5 border-t border-[var(--border-color)] pt-4 text-xs leading-relaxed text-[var(--text-muted)]">
                No sign-up or email. Anyone with a link can edit unless you add a password. Unused spaces may clear after 30 days.
              </p>
            </div>

            {/* Right column: Faithful interactive workspace preview */}
            <div className="min-w-0 lg:col-span-7">
              <HomepageWorkspacePreview
                previewSlug={effectivePreviewSlug}
                onLaunchWithContent={handleLaunchWithContent}
                onOpenNewSpace={() => void handleRandomSpace()}
                launchingDraft={launchingDraft}
              />
              <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                Interactive preview — try editing the sample note, or switch tabs to see Phone QR and Password Lock.
              </p>
            </div>
          </div>
        </section>

        {/* Section 2: 3-Step Flow */}
        <section
          id="how-it-works"
          className="border-y border-[var(--border-color)] bg-[var(--bg-surface)]"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 divide-y divide-[var(--border-color)] md:grid-cols-3 md:divide-y-0 md:divide-x">
            <div className="px-5 py-6 sm:px-7 sm:py-8">
              <p className="font-mono text-xs font-semibold text-[var(--accent-text)]">01</p>
              <h2 className="mt-2 text-base font-bold text-[var(--text-main)]">
                Pick a link, no sign-up
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                Type a memorable word like <code className="font-mono text-xs text-[var(--text-main)]">/s/trip-plan</code> or generate a private-style random URL in one click.
              </p>
            </div>

            <div className="px-5 py-6 sm:px-7 sm:py-8">
              <p className="font-mono text-xs font-semibold text-[var(--accent-text)]">02</p>
              <h2 className="mt-2 text-base font-bold text-[var(--text-main)]">
                Write notes and drop files
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                Edit checklists, formatted text, tables, or diagrams beside PDFs, videos, or ZIP archives up to 500 MB per file.
              </p>
            </div>

            <div className="px-5 py-6 sm:px-7 sm:py-8">
              <p className="font-mono text-xs font-semibold text-[var(--accent-text)]">03</p>
              <h2 className="mt-2 text-base font-bold text-[var(--text-main)]">
                Share or switch devices
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                Send the link to teammates, scan the toolbar QR code from your phone, or lock the page with a password anytime.
              </p>
            </div>
          </div>
        </section>

        {/* Section 3: Capabilities & Honest Boundaries */}
        <section id="capabilities" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-main)]">
                Notes and files belong on the same page.
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[var(--text-muted)]">
                Instead of sending a text link in one app and files in another, FileShare puts your instructions, checklist, and downloads in one workspace anyone can open in a browser.
              </p>
              <div className="pt-1">
                <Link
                  href="/guide"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-text)] hover:underline"
                >
                  <span>Read the step-by-step User Guide</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7">
              <ul className="divide-y divide-[var(--border-color)] border-y border-[var(--border-color)] list-none p-0 m-0">
                <li className="flex gap-4 py-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-main)]">
                      Live Markdown notes, checklists, and diagrams
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                      Write headings, task lists, tables, code snippets, or Mermaid flowcharts. Edits sync automatically across open tabs, and you can export to Markdown, HTML, PDF, or ZIP.
                    </p>
                  </div>
                </li>

                <li className="flex gap-4 py-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <FolderOpen className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-main)]">
                      Up to 500 MB per file beside your notes
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                      Drag and drop videos, slides, documents, images, or archives anywhere on the workspace. Preview supported files in-browser or download everything at once as a ZIP.
                    </p>
                  </div>
                </li>

                <li className="flex gap-4 py-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-main)]">
                      Move files between phone and computer
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                      Upload a photo or document from your phone, then open the same link on your laptop later—or scan the workspace QR code when both screens are next to each other.
                    </p>
                  </div>
                </li>

                <li className="flex gap-4 py-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
                    <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-main)]">
                      Optional password lock and link renaming
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-[var(--text-muted)]">
                      Keep workspaces open for quick teamwork, or set a password from the top toolbar. Need a cleaner URL later? Rename the slug and the old link automatically redirects.
                    </p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Honest Fit & Limits Panel */}
          <div className="mt-12 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Good to know before you share
            </h3>
            <div className="mt-5 grid gap-6 md:grid-cols-2">
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wide text-[var(--accent-text)]">
                  Best for
                </p>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Meeting agendas, study packets, moving photos or videos up to 500 MB from phone to PC, classroom or workshop handouts, and short-term group handoffs where you do not want everyone to create an account.
                </p>
              </div>
              <div className="space-y-2">
                <p className="text-xs font-mono uppercase tracking-wide text-[var(--text-muted)]">
                  Clear limits
                </p>
                <ul className="space-y-1.5 text-sm text-[var(--text-muted)] list-disc pl-4 m-0">
                  <li>
                    <strong className="font-semibold text-[var(--text-main)]">500 MB per file:</strong>{" "}
                    Supports common images, PDFs, Office docs, archives, audio, and video.
                  </li>
                  <li>
                    <strong className="font-semibold text-[var(--text-main)]">Temporary workspaces:</strong>{" "}
                    Spaces inactive for more than 30 days may be cleaned up, so export notes and download files you need to keep.
                  </li>
                  <li>
                    <strong className="font-semibold text-[var(--text-main)]">Not end-to-end encrypted:</strong>{" "}
                    Connections use HTTPS and an optional password restricts link access, so avoid uploading sensitive secrets.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Workflows & Practical Guides Directory */}
        <section className="border-t border-[var(--border-color)] bg-[var(--bg-surface)]/40">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
            <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
              {/* Workflows */}
              <div className="lg:col-span-5">
                <h2 className="text-xl font-bold text-[var(--text-main)]">
                  Common workflows
                </h2>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  Compare how FileShare fits everyday tasks.
                </p>
                <div className="mt-4 divide-y divide-[var(--border-color)] overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
                  {intentLinks.map((intent) => (
                    <Link
                      key={intent.slug}
                      href={`/${intent.slug}`}
                      className="group flex items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
                    >
                      <span>{intent.title}</span>
                      <ArrowRight
                        className="h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] group-hover:translate-x-0.5 transition-all"
                        aria-hidden="true"
                      />
                    </Link>
                  ))}
                </div>
              </div>

              {/* Practical Guides */}
              <div className="lg:col-span-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-bold text-[var(--text-main)]">
                      Practical guides
                    </h2>
                    <p className="mt-1 text-sm text-[var(--text-muted)]">
                      Tips on shared notes, link hygiene, and file workflows.
                    </p>
                  </div>
                  <Link
                    href="/resources"
                    className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
                  >
                    Browse all resources →
                  </Link>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {resourceLinks.map((resource) => (
                    <Link
                      key={resource.slug}
                      href={`/resources/${resource.slug}`}
                      className="group rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 hover:border-[var(--accent-primary)] transition-colors"
                    >
                      <span className="block font-mono text-[11px] font-medium text-[var(--accent-text)]">
                        {resource.category}
                      </span>
                      <span className="mt-1 block text-sm font-semibold leading-snug text-[var(--text-main)] group-hover:text-[var(--accent-text)] transition-colors">
                        {resource.title}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 5: FAQ */}
        <section id="faq" className="border-t border-[var(--border-color)] bg-[var(--bg-main)]">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
              <header className="lg:col-span-4 space-y-3">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-main)]">
                  Frequently asked questions
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">
                  Straightforward answers about pricing, upload sizes, syncing, and passwords.
                </p>
                <p className="pt-1 text-xs">
                  <Link
                    href="/guide"
                    className="font-semibold text-[var(--accent-text)] hover:underline"
                  >
                    View the complete User Guide →
                  </Link>
                </p>
              </header>

              <div className="lg:col-span-8 divide-y divide-[var(--border-color)] border-y border-[var(--border-color)]">
                {HOMEPAGE_FAQ.map((item) => (
                  <details key={item.question} className="group">
                    <summary className="flex items-center justify-between gap-4 py-4 sm:py-5 text-left text-sm sm:text-base font-semibold text-[var(--text-main)] hover:text-[var(--accent-text)] cursor-pointer transition-colors list-none [&::-webkit-details-marker]:hidden">
                      <span>{item.question}</span>
                      <ChevronDown
                        className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180 group-open:text-[var(--accent-text)]"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="pb-5 pr-8 text-sm leading-relaxed text-[var(--text-muted)]">
                      {item.answer}
                    </div>
                  </details>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Section 6: Closing Launch Band */}
        <section className="border-t border-[var(--border-color)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 sm:px-6 sm:py-12 md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl space-y-1.5">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
                Start with a link.
              </h2>
              <p className="text-sm text-[var(--text-muted)]">
                Open an empty workspace right now, or jump back up to choose your own name.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                onClick={() => void handleRandomSpace()}
                loading={creatingRandom}
                variant="primary"
                size="md"
                className="!rounded-lg !px-5 !text-xs !font-semibold"
                iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Open random workspace
              </Button>
              <Button
                onClick={focusLauncherInput}
                variant="secondary"
                size="md"
                className="!rounded-lg !px-5 !text-xs !font-semibold"
              >
                Name your own link
              </Button>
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
