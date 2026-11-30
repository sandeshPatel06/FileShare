"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Copy,
  FileArchive,
  FileText,
  FileVideo,
  FolderOpen,
  HardDrive,
  History,
  Pin,
  QrCode,
  Search,
  Share2,
  Shuffle,
  Smartphone,
  Trash2,
  Upload,
  Users,
  Zap,
} from "lucide-react";

import dynamic from "next/dynamic";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/Footer";
import { ThemeToggle } from "./ThemeToggle";
import { useRecentSpaces, type RecentSpaceItem } from "@/hooks/useRecentSpaces";
import { generateSlug } from "@/lib/slugGenerator";
import { HOMEPAGE_FAQ } from "@/lib/homepageFaq";
import { slugSchema } from "@/lib/validators";
import { copyToClipboard } from "@/lib/clipboard";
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

interface QuickPreset {
  label: string;
  slug: string;
}

const QUICK_PRESETS: QuickPreset[] = [
  { label: "meeting-notes", slug: "meeting-notes" },
  { label: "study-group", slug: "study-group" },
  { label: "phone-transfer", slug: "phone-transfer" },
  { label: "quick-notes", slug: "quick-notes" },
  { label: "trip-photos", slug: "trip-photos" },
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

/** Friendly, tactile, interactive workspace simulator for normal users */
function InteractiveWorkbench({ previewSlug }: { previewSlug: string }) {
  const [activeTab, setActiveTab] = useState<"notes" | "vault" | "qr">("notes");
  const [copiedLink, setCopiedLink] = useState(false);
  const [completedTasks, setCompletedTasks] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: false,
    3: false,
  });

  const toggleTask = (index: number) => {
    setCompletedTasks((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const handleCopySample = async () => {
    const url = `${window.location.origin}/s/${previewSlug}`;
    const success = await copyToClipboard(url);
    if (!success) {
      showToast("Could not copy the example workspace link", "error");
      return;
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  };

  return (
    <figure className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden text-left m-0">
      {/* Workbench Header Tab Bar */}
      <header className="px-3 py-2.5 bg-[var(--header-bg)] border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Simple User Tabs */}
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] p-1">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            aria-pressed={activeTab === "notes"}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "notes"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Notes</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            aria-pressed={activeTab === "vault"}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "vault"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Files</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("qr")}
            aria-pressed={activeTab === "qr"}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "qr"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Send to Phone</span>
          </button>
        </div>

        {/* Live Link and Indicator */}
        <span className="text-[11px] font-mono text-[var(--text-muted)]">
          Example workspace
        </span>
      </header>

      {/* Tab 1: Shared Notes Pane */}
      {activeTab === "notes" && (
        <div className="p-5 sm:p-6 bg-[var(--bg-main)] space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[var(--text-main)]">Project Ideas &amp; Checklist</span>
              <span className="px-2 py-0.5 rounded border border-[var(--border-color)] text-[var(--text-muted)] text-[10px] font-medium">
                Example
              </span>
            </div>
            <span className="hidden sm:inline text-[11px] text-[var(--text-muted)]">Markdown preview</span>
          </div>

          <div className="space-y-3 text-sm">
            <p className="text-xs text-[var(--text-muted)]">
              Try the checklist, then open a workspace to edit and share it:
            </p>

            <ul className="space-y-2 list-none p-0 m-0">
              <li
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(completedTasks[0])}
                  onChange={() => toggleTask(0)}
                  aria-label="Upload video recording"
                  className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className={completedTasks[0] ? "line-through text-[var(--text-muted)] text-xs sm:text-sm" : "text-[var(--text-main)] text-xs sm:text-sm font-medium"}>
                  Upload vacation video recording (340 MB) to File Vault
                </span>
              </li>

              <li
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(completedTasks[1])}
                  onChange={() => toggleTask(1)}
                  aria-label="Finalize presentation notes"
                  className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className={completedTasks[1] ? "line-through text-[var(--text-muted)] text-xs sm:text-sm" : "text-[var(--text-main)] text-xs sm:text-sm font-medium"}>
                  Finalize presentation slides and meeting points
                </span>
              </li>

              <li
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(completedTasks[2])}
                  onChange={() => toggleTask(2)}
                  aria-label="Scan QR code to preview on phone"
                  className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className={completedTasks[2] ? "line-through text-[var(--text-muted)] text-xs sm:text-sm" : "text-[var(--text-main)] text-xs sm:text-sm font-medium"}>
                  Scan QR code with phone camera to preview notes on mobile
                </span>
              </li>

              <li
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)]"
              >
                <input
                  type="checkbox"
                  checked={Boolean(completedTasks[3])}
                  onChange={() => toggleTask(3)}
                  aria-label="Share link with team members"
                  className="w-4 h-4 rounded accent-[var(--accent-primary)] cursor-pointer"
                />
                <span className={completedTasks[3] ? "line-through text-[var(--text-muted)] text-xs sm:text-sm" : "text-[var(--text-main)] text-xs sm:text-sm font-medium"}>
                  Send this link to friends and teammates
                </span>
              </li>
            </ul>
          </div>

          <div className="p-3.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--text-main)]">
                <Share2 className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                Shared workspace
              </span>
              <span>Notes and files use one link</span>
            </div>
            <svg viewBox="0 0 460 56" className="w-full h-auto overflow-visible select-none" fill="none" aria-hidden="true">
              <rect x="6" y="10" width="105" height="36" rx="8" className="fill-[var(--bg-main)] stroke-[var(--border-color)]" strokeWidth="1" />
              <text x="58" y="32" textAnchor="middle" className="fill-[var(--text-main)] text-[11px] font-semibold">Your browser</text>

              <rect x="180" y="8" width="100" height="40" rx="10" className="fill-[var(--bg-main)] stroke-[var(--accent-primary)]" strokeWidth="1.5" />
              <text x="230" y="27" textAnchor="middle" className="fill-[var(--accent-text)] text-[11px] font-bold">Workspace</text>
              <text x="230" y="40" textAnchor="middle" className="fill-[var(--text-muted)] text-[9px]">Shared link</text>

              <rect x="349" y="10" width="105" height="36" rx="8" className="fill-[var(--bg-main)] stroke-[var(--border-color)]" strokeWidth="1" />
              <text x="401" y="32" textAnchor="middle" className="fill-[var(--text-main)] text-[11px] font-semibold">Other browser</text>
              <path d="M 111 28 L 180 28" stroke="var(--border-color)" strokeWidth="1.5" />
              <path d="M 280 28 L 349 28" stroke="var(--border-color)" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      )}

      {/* Tab 2: Files Vault Pane */}
      {activeTab === "vault" && (
        <div className="p-5 sm:p-6 bg-[var(--bg-main)] space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 text-xs text-[var(--text-muted)]">
            <span className="font-bold text-sm text-[var(--text-main)]">Files · up to 500 MB each</span>
            <span className="font-medium text-[var(--text-muted)]">Example</span>
          </div>

          <div className="space-y-3">
            <div className="p-4 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 shrink-0">
                    <FileVideo className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[var(--text-main)] text-xs sm:text-sm">
                      Vacation-Video-4K.mp4
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      340.2 MB · Example file
                    </div>
                  </div>
                </div>
                <span className="font-semibold text-xs text-[var(--accent-text)] shrink-0">
                  84% · Example
                </span>
              </div>
              {/* Illustrative upload progress */}
              <div className="w-full h-2 rounded-full bg-[var(--bg-main)] overflow-hidden">
                <div className="h-full bg-[var(--accent-primary)] rounded-full w-[84%]" />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>285 MB of 340 MB uploaded</span>
                <span>Sample progress</span>
              </div>
            </div>

            {/* Ready to Download File */}
            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 shrink-0">
                  <FileArchive className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-bold text-[var(--text-main)] text-xs sm:text-sm">
                    Study-Notes-And-Books.zip
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">
                    85.4 MB · Ready to download anytime
                  </div>
                </div>
              </div>
              <span className="text-[11px] text-[var(--text-muted)]">Example file</span>
            </div>
          </div>

          <div className="p-3.5 rounded-lg border border-dashed border-[var(--border-color)] text-center text-xs text-[var(--text-muted)] bg-[var(--bg-surface)]/50">
            Drop supported files up to 500 MB each into a workspace.
          </div>
        </div>
      )}

      {/* Tab 3: Share the workspace link across devices */}
      {activeTab === "qr" && (
        <div className="p-6 sm:p-8 bg-[var(--bg-main)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--accent-text)]">
              <QrCode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="space-y-2 max-w-sm">
              <div className="text-base font-bold text-[var(--text-main)]">
                Open this workspace on another device
              </div>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Copy the workspace link, or open a workspace and use its QR code to scan from your phone.
              </p>
            </div>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto">
            <code className="rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-muted)]">
              /s/{previewSlug}
            </code>
            <button
              type="button"
              onClick={handleCopySample}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{copiedLink ? "Copied" : "Copy example link"}</span>
            </button>
          </div>
        </div>
      )}
    </figure>
  );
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

/** Isolated modal component to prevent re-rendering LandingPage on search keystrokes */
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
      title={`Your Recent Spaces (${recentSpaces.length})`}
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
              placeholder="Search your workspaces..."
              aria-label="Search your workspaces"
              className="w-full bg-transparent text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
        )}

        {sorted.length === 0 ? (
          <div className="p-6 text-center text-xs text-[var(--text-muted)]">
            No recent workspaces found in this browser yet.
          </div>
        ) : (
          <ul className="max-h-72 space-y-2 overflow-y-auto pr-1 list-none p-0 m-0">
            {sorted.map((space) => (
              <li
                key={space.slug}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] text-xs"
              >
                <div className="flex-1 min-w-0 pr-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate(space.slug);
                    }}
                    className="w-full text-left truncate font-semibold text-[var(--text-main)] cursor-pointer hover:underline"
                  >
                    /s/{space.slug}
                  </button>
                  <div className="text-[10px] text-[var(--text-muted)]">
                    {clientNow ? formatRelativeTime(space.lastVisited, clientNow) : ""}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTogglePin(space.slug)}
                    title={space.pinned ? "Unpin space" : "Pin space"}
                    aria-label={space.pinned ? "Unpin space" : "Pin space"}
                    className={`min-h-[32px] min-w-[32px] flex items-center justify-center p-1 rounded transition-colors cursor-pointer ${
                      space.pinned
                        ? "text-[var(--accent-text)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    }`}
                  >
                    <Pin className={`w-3.5 h-3.5 ${space.pinned ? "fill-current" : ""}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(space.slug)}
                    title="Remove space"
                    aria-label="Remove space from history"
                    className="min-h-[32px] min-w-[32px] flex items-center justify-center p-1 text-[var(--text-muted)] hover:text-red-400 cursor-pointer rounded"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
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
  const [isRecentModalOpen, setIsRecentModalOpen] = useState<boolean>(false);

  const effectivePreviewSlug = useMemo(() => {
    const cleaned = sanitizeSlug(slugInput);
    return cleaned || suggestedSlug || "team-notes";
  }, [slugInput, suggestedSlug]);

  const navigateToSpace = useCallback((rawSlug: string) => {
    const cleaned = sanitizeSlug(rawSlug) || generateSlug();
    router.push(`/s/${cleaned}`);
  }, [router]);

  const handleOpenCustomSpace = useCallback(() => {
    const candidate = sanitizeSlug(slugInput) || suggestedSlug;
    const parsed = slugSchema.safeParse(candidate);
    if (!parsed.success) {
      setSlugError(parsed.error.issues[0]?.message ?? "Enter a valid workspace name.");
      inputRef.current?.focus();
      return;
    }
    setSlugError(null);
    navigateToSpace(parsed.data);
  }, [slugInput, suggestedSlug, navigateToSpace]);

  const handleHeroFormSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleOpenCustomSpace();
  }, [handleOpenCustomSpace]);

  const handleRandomSpace = useCallback(() => {
    const fresh = generateSlug();
    router.push(`/s/${fresh}`);
  }, [router]);

  const handleShufflePlaceholder = useCallback(() => {
    const fresh = generateSlug();
    setSuggestedSlug(fresh);
    setSlugInput(fresh);
    setSlugError(null);
    inputRef.current?.focus();
  }, []);

  // Global keyboard shortcuts (N for new space, R for recent spaces)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Skip if user is actively focused on an input or textarea
      if (
        document.activeElement instanceof HTMLInputElement ||
        document.activeElement instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleRandomSpace();
      } else if (
        (e.key === "r" || e.key === "R") &&
        !e.metaKey &&
        !e.ctrlKey &&
        recentSpaces.length > 0
      ) {
        e.preventDefault();
        setIsRecentModalOpen(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleRandomSpace, recentSpaces.length]);

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-main)] flex flex-col selection:bg-[var(--badge-bg)] selection:text-[var(--accent-text)]">
      {/* Clean, Simple Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border-color)] bg-[var(--header-bg)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-sm font-bold tracking-tight text-[var(--text-main)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white shrink-0 shadow-sm">
                <FolderOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="text-base">FileShare</span>
            </Link>
            <span className="hidden sm:inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--badge-bg)] text-[var(--accent-text)] border border-[var(--badge-border)]">
              Free · No account
            </span>
          </div>

          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-muted)]">
            <a href="#how-it-works" className="py-1 hover:text-[var(--text-main)] transition-colors">
              At a glance
            </a>
            <a href="#features" className="py-1 hover:text-[var(--text-main)] transition-colors">
              Features
            </a>
            <Link href="/guide" className="py-1 hover:text-[var(--text-main)] transition-colors">
              Help Guide
            </Link>
            <a href="#faq" className="py-1 hover:text-[var(--text-main)] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {recentSpaces.length > 0 && (
              <button
                type="button"
                onClick={() => setIsRecentModalOpen(true)}
                aria-label={`View ${recentSpaces.length} recent workspaces`}
                title="View your recent workspaces"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer transition-colors"
              >
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Recent</span>
                <span className="rounded-full bg-[var(--badge-bg)] px-1.5 py-0.2 text-[10px] text-[var(--accent-text)] font-semibold">
                  {recentSpaces.length}
                </span>
              </button>
            )}

            <ThemeToggle />

            <Button
              variant="primary"
              size="sm"
              icon={<Zap className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={handleRandomSpace}
              title="Create a new workspace"
              className="!min-h-[44px]"
            >
              <span>New workspace</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section: Welcoming, Clear, Human */}
        <section className="max-w-6xl mx-auto w-full px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="min-w-0 lg:col-span-5">
              {/* Main Headline */}
              <p className="mb-3 text-xs font-mono uppercase tracking-wide text-[var(--accent-text)]">
                <a
                  href="https://github.com/sandeshPatel06/file-share"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  Open source
                </a>
                {" · Free · No account"}
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[var(--text-main)] leading-[1.1] mb-4">
                Live notes and file sharing. No account needed.
              </h1>

              <p className="max-w-xl text-sm sm:text-base text-[var(--text-muted)] leading-relaxed mb-6">
                Write together in Markdown, then share files up to 500 MB each from the same link.
              </p>

              <form
                id="workspace-launcher"
                onSubmit={handleHeroFormSubmit}
                className="max-w-xl p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] focus-within:border-[var(--accent-primary)] transition-colors flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex flex-1 items-center rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] px-3 sm:border-transparent min-h-[46px]">
                  <span className="shrink-0 pr-1 font-mono text-xs text-[var(--text-muted)]" aria-hidden="true">
                    /s/
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={slugInput}
                    onChange={(e) => {
                      setSlugInput(e.target.value);
                      setSlugError(null);
                    }}
                    placeholder={suggestedSlug}
                    aria-label="Name your workspace"
                    aria-invalid={Boolean(slugError)}
                    aria-describedby={slugError ? "workspace-slug-error" : undefined}
                    className="w-full bg-transparent text-xs text-[var(--text-main)] placeholder-[var(--text-muted)] focus:outline-none sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleShufflePlaceholder}
                    title="Generate another name"
                    aria-label="Generate another name"
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md p-2 text-[var(--text-muted)] transition-colors hover:text-[var(--text-main)]"
                  >
                    <Shuffle className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="min-h-[44px] flex-1 rounded-md !px-5 !py-2.5 !text-xs !font-bold sm:flex-initial"
                  iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  Open workspace
                </Button>
              </form>

              {slugError && (
                <p id="workspace-slug-error" role="alert" className="mt-2 text-xs text-[var(--status-danger-text)]">
                  {slugError}
                </p>
              )}

              <button
                type="button"
                onClick={handleRandomSpace}
                className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[var(--accent-text)] transition-colors hover:text-[var(--text-main)]"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                or get a random workspace name
              </button>
              <p className="mb-5 text-xs leading-relaxed text-[var(--text-muted)]">
                No account or email. Anyone with the link can edit; add a password if you need to limit access.
              </p>

              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <span className="mr-1">Try a name:</span>
                {QUICK_PRESETS.map((preset) => (
                  <button
                    key={preset.slug}
                    type="button"
                    onClick={() => navigateToSpace(preset.slug)}
                    className="inline-flex min-h-[44px] items-center rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-main)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--accent-text)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="min-w-0 lg:col-span-7">
              <InteractiveWorkbench previewSlug={effectivePreviewSlug} />
              <p className="mt-2 text-right text-[11px] text-[var(--text-muted)]">
                Interactive example · sample content, not a live workspace
              </p>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="border-y border-[var(--border-color)] bg-[var(--bg-surface)]">
          <div className="mx-auto grid max-w-6xl gap-px bg-[var(--border-color)] sm:grid-cols-3">
            <div className="bg-[var(--bg-surface)] px-5 py-5 sm:px-6">
              <p className="font-mono text-xl font-semibold text-[var(--text-main)]">0 forms</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">No account or email to start</p>
            </div>
            <div className="bg-[var(--bg-surface)] px-5 py-5 sm:px-6">
              <p className="font-mono text-xl font-semibold text-[var(--text-main)]">500 MB</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Maximum per file</p>
            </div>
            <div className="bg-[var(--bg-surface)] px-5 py-5 sm:px-6">
              <p className="font-mono text-xl font-semibold text-[var(--text-main)]">1 link</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">Notes and files in one workspace</p>
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-[var(--border-color)] bg-[var(--bg-main)]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <header className="mb-8 max-w-2xl">
              <p className="mb-2 text-xs font-mono uppercase tracking-wide text-[var(--accent-text)]">Three ways to use it</p>
              <h2 className="text-2xl font-bold tracking-tight text-[var(--text-main)] sm:text-3xl">
                One workspace for the things you share.
              </h2>
            </header>

            <div className="divide-y divide-[var(--border-color)]">
              <article className="grid gap-5 py-6 sm:grid-cols-12 sm:items-center sm:gap-8">
                <div className="sm:col-span-5">
                  <div className="mb-3 flex items-center gap-2 text-[var(--accent-text)]">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-mono uppercase tracking-wide">Notes</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-main)]">Write together, without setting up a team</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    Open a Markdown workspace, add notes or a checklist, then share its link. Changes sync to connected sessions.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateToSpace("meeting-notes")}
                    className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--text-main)]"
                  >
                    Try a notes workspace <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="sm:col-span-7">
                  <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 font-mono text-xs leading-6 text-[var(--text-muted)]">
                    <p className="text-[var(--text-main)]"># Meeting notes</p>
                    <p className="mt-2">- Agenda and decisions</p>
                    <p>- [ ] Add next steps</p>
                    <p>- Share the workspace link</p>
                    <p className="mt-3 border-t border-[var(--border-color)] pt-2 font-sans text-[11px]">Example Markdown · changes sync to open sessions</p>
                  </div>
                </div>
              </article>

              <article className="grid gap-5 py-6 sm:grid-cols-12 sm:items-center sm:gap-8">
                <div className="order-2 sm:order-1 sm:col-span-7">
                  <div className="rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-4">
                    <div className="flex items-center gap-3">
                      <FileArchive className="h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--text-main)]">workshop-materials.zip</p>
                        <p className="mt-1 text-xs text-[var(--text-muted)]">Example file · up to 500 MB per upload</p>
                      </div>
                      <HardDrive className="h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                    </div>
                    <div className="mt-4 border-t border-[var(--border-color)] pt-3 text-[11px] text-[var(--text-muted)]">
                      Notes and uploaded files stay together in the workspace.
                    </div>
                  </div>
                </div>
                <div className="order-1 sm:order-2 sm:col-span-5">
                  <div className="mb-3 flex items-center gap-2 text-[var(--accent-text)]">
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-mono uppercase tracking-wide">Files</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-main)]">Send a file with its context</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    Drop supported files beside the note that explains them. Each file can be up to 500 MB.
                  </p>
                  <Link href="/share-large-files" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--text-main)]">
                    File sharing details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>

              <article className="grid gap-5 py-6 sm:grid-cols-12 sm:items-center sm:gap-8">
                <div className="sm:col-span-5">
                  <div className="mb-3 flex items-center gap-2 text-[var(--accent-text)]">
                    <Smartphone className="h-4 w-4" aria-hidden="true" />
                    <span className="text-xs font-mono uppercase tracking-wide">Phone to computer</span>
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-main)]">Move between devices with a link</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                    Open the same workspace on your phone and computer. Use the QR button in the workspace toolbar to get its link on your phone.
                  </p>
                  <Link href="/phone-to-pc-transfer" className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--text-main)]">
                    Phone transfer details <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <div className="sm:col-span-7">
                  <div className="grid grid-cols-[auto_1fr_auto] items-center gap-3 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 text-xs">
                    <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-mono text-[var(--text-main)]">Computer</span>
                    <span className="h-px bg-[var(--border-color)]" aria-hidden="true" />
                    <span className="rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] px-3 py-2 font-mono text-[var(--text-main)]">Phone</span>
                    <p className="col-span-3 text-[11px] text-[var(--text-muted)]">One shared URL · use the actual QR code inside a workspace</p>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="py-12 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="mb-9">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
              Find a workspace for your task
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Compare practical ways to use FileShare, from phone transfers to workshop notes.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {intentLinks.map((intent) => (
                <Link
                  key={intent.slug}
                  href={`/${intent.slug}`}
                  className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 text-sm font-semibold text-[var(--text-main)] hover:border-[var(--border-glow)] transition-colors"
                >
                  {intent.title}
                </Link>
              ))}
            </div>
          </div>

          <div className="mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-main)]">
              Practical Guides
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Explore notes, collaboration, file-sharing, and security workflows.
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resourceLinks.map((resource) => (
              <Link
                key={resource.slug}
                href={`/resources/${resource.slug}`}
                className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-4 hover:border-[var(--border-glow)] transition-colors"
              >
                <span className="mb-2 block text-[11px] font-mono text-[var(--accent-primary)]">
                  {resource.category}
                </span>
                <span className="text-sm font-semibold text-[var(--text-main)]">
                  {resource.title}
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Section 5: Technical FAQ */}
        <section id="faq" className="py-16 max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <header className="space-y-2 text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-main)]">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">
              Answers to common questions about notes, files, and privacy.
            </p>
          </header>

          <div className="divide-y divide-[var(--border-color)] rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden shadow-sm">
            {HOMEPAGE_FAQ.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex items-center justify-between gap-3 p-4 sm:p-5 text-left text-xs sm:text-sm font-semibold text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] cursor-pointer transition-colors list-none [&::-webkit-details-marker]:hidden">
                    <span>{item.question}</span>
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 motion-reduce:transition-none group-open:rotate-180 group-open:text-[var(--accent-text)]" aria-hidden="true" />
                  </summary>
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                    {item.answer}
                  </div>
                </details>
              ))}
          </div>
        </section>

        {/* Section 5: Launch Colophon Banner */}
        <section className="border-t border-[var(--border-color)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-10 sm:px-6 sm:py-12 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-main)]">
              Start with a link.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              No account or email. Add a password only if you want to limit access.
            </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="#workspace-launcher"
                className="inline-flex min-h-11 items-center justify-center rounded-md bg-[var(--accent-primary)] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              >
                Choose a workspace name
              </a>
              <Button
                onClick={handleRandomSpace}
                variant="secondary"
                size="md"
                className="!px-5 !py-2.5 rounded-md !text-xs"
              >
                Get a random name
              </Button>
            </div>
          </div>
        </section>
      </main>

      <Footer />

      {/* Recent Spaces Modal (Mounted only when open) */}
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
