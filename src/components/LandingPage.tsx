"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Copy,
  Download,
  FileArchive,
  FileText,
  FileVideo,
  FolderOpen,
  HardDrive,
  History,
  Lock,
  Pin,
  QrCode,
  Search,
  Share2,
  Shield,
  Shuffle,
  Smartphone,
  Sparkles,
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

const Modal = dynamic(() => import("@/components/ui/Modal").then((m) => m.Modal), { ssr: false });

export interface LandingPageProps {
  defaultSlug: string;
}

interface QuickPreset {
  label: string;
  slug: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

const QUICK_PRESETS: QuickPreset[] = [
  { label: "meeting-notes", slug: "meeting-notes" },
  { label: "study-group", slug: "study-group" },
  { label: "phone-transfer", slug: "phone-transfer" },
  { label: "quick-notes", slug: "quick-notes" },
  { label: "trip-photos", slug: "trip-photos" },
];

// Verbatim match with Schema.org FAQPage JSON-LD in src/app/page.tsx
const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Is FileShare free to use, and do I need to register?",
    answer:
      "Yes, FileShare is 100% free with zero registration required. There are no forms to fill out, no email confirmations, and no subscriptions. You can start typing or uploading immediately.",
  },
  {
    question: "What is the file size upload limit?",
    answer:
      "You can upload files up to 500 MB each. FileShare supports multi-file uploads including videos, zip archives, images, PDFs, and documents.",
  },
  {
    question: "How does real-time synchronization work?",
    answer:
      "FileShare uses instant live sync so changes appear across all connected browsers in milliseconds. When anyone edits notes or uploads a file, it shows up automatically without refreshing.",
  },
  {
    question: "Can I protect my workspace with a password?",
    answer:
      "Yes. Click Lock Space in the top bar to set a password. Anyone visiting the link will need to enter your password to view or edit notes and files.",
  },
  {
    question: "How do I open my workspace on mobile devices?",
    answer:
      "Click the QR code button in the top bar. Scan it with your phone's camera to instantly open and edit your workspace on mobile.",
  },
  {
    question:
      "How is FileShare different from Pastebin, Google Drive, or WeTransfer?",
    answer:
      "Unlike Pastebin, FileShare syncs your typing live, renders rich notes and diagrams, and supports 500MB file uploads. Unlike Google Drive or WeTransfer, there is no account to create, no email addresses needed, and workspaces open instantly with a link.",
  },
  {
    question: "Can I write Markdown and render Mermaid diagrams?",
    answer:
      "Yes. FileShare supports formatted text (headings, task lists, tables) and renders flowcharts and visual diagrams automatically in real time.",
  },
];

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_/\s]/g, "")
    .replace(/[\s/]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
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

  const handleCopySample = () => {
    try {
      if (typeof window !== "undefined" && navigator.clipboard) {
        void navigator.clipboard.writeText(
          `${window.location.origin}/projects/${previewSlug}`
        );
      }
    } catch {
      // Ignore clipboard write failures in restricted contexts
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1500);
  };

  return (
    <figure className="rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)] shadow-xl overflow-hidden text-left m-0">
      {/* Workbench Header Tab Bar */}
      <header className="px-4 py-3 bg-[var(--header-bg)] border-b border-[var(--border-color)] flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Simple User Tabs */}
        <div className="flex items-center gap-1.5 bg-[var(--bg-main)] p-1 rounded-lg border border-[var(--border-color)]">
          <button
            type="button"
            onClick={() => setActiveTab("notes")}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "notes"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-sm border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <FileText className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Shared Notes</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("vault")}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "vault"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-sm border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Files (500MB)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("qr")}
            className={`px-3 py-1.5 rounded-md text-xs flex items-center gap-1.5 transition-colors cursor-pointer font-medium ${
              activeTab === "qr"
                ? "bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-sm border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Send to Phone</span>
          </button>
        </div>

        {/* Live Link and Indicator */}
        <div className="flex items-center gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)] bg-[var(--bg-main)] px-3 py-1.5 rounded-lg border border-[var(--border-color)] font-mono text-[11px]">
            <Lock className="w-3 h-3 text-[var(--accent-text)]" aria-hidden="true" />
            <span className="truncate max-w-[150px] sm:max-w-[200px]">
              filesp.pages.dev/projects/{previewSlug}
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[var(--status-success-text)] font-semibold bg-[var(--status-success-bg)] px-2.5 py-1.5 rounded-lg border border-[var(--status-success-border)] text-xs">
            <span className="relative flex h-2 w-2 items-center justify-center">
              <span className="animate-radar-ring absolute inline-flex h-full w-full rounded-full bg-[var(--status-success-text)]" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[var(--status-success-text)]" />
            </span>
            <span>Live Sync</span>
          </div>
        </div>
      </header>

      {/* Tab 1: Shared Notes Pane */}
      {activeTab === "notes" && (
        <div className="p-5 sm:p-6 bg-[var(--bg-main)] space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 text-xs text-[var(--text-muted)]">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm text-[var(--text-main)]">Project Ideas &amp; Checklist</span>
              <span className="px-2 py-0.5 rounded-full bg-[var(--badge-bg)] text-[var(--accent-text)] text-[10px] font-medium">
                Auto-Saved
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[var(--accent-text)] font-medium">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span>2 people editing now</span>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <p className="text-xs text-[var(--text-muted)]">
              Click any item below to check it off or see how it updates in real time:
            </p>

            <ul className="space-y-2 list-none p-0 m-0">
              <li
                onClick={() => toggleTask(0)}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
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
                onClick={() => toggleTask(1)}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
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
                onClick={() => toggleTask(2)}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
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
                onClick={() => toggleTask(3)}
                className="flex items-center gap-3 p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] cursor-pointer transition-colors"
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

          {/* Friendly Animated Visual Line */}
          <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-2">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span className="flex items-center gap-1.5 font-semibold text-[var(--text-main)]">
                <Share2 className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                Instant Device Synchronization
              </span>
              <span className="text-[var(--accent-text)] font-semibold">Updates immediately</span>
            </div>
            <svg viewBox="0 0 460 56" className="w-full h-auto overflow-visible select-none" fill="none" aria-hidden="true">
              <rect x="6" y="10" width="105" height="36" rx="8" className="fill-[var(--bg-main)] stroke-[var(--border-color)]" strokeWidth="1" />
              <text x="58" y="32" textAnchor="middle" className="fill-[var(--text-main)] text-[11px] font-semibold">Your Laptop</text>

              <rect x="180" y="8" width="100" height="40" rx="10" className="fill-[var(--bg-main)] stroke-[var(--accent-primary)]" strokeWidth="1.5" />
              <text x="230" y="27" textAnchor="middle" className="fill-[var(--accent-text)] text-[11px] font-bold">Instant Sync</text>
              <text x="230" y="40" textAnchor="middle" className="fill-[var(--text-muted)] text-[9px]">Zero delays</text>

              <rect x="349" y="10" width="105" height="36" rx="8" className="fill-[var(--bg-main)] stroke-[var(--border-color)]" strokeWidth="1" />
              <text x="401" y="32" textAnchor="middle" className="fill-[var(--text-main)] text-[11px] font-semibold">Friend Phone</text>

              {/* Animated stream dashes */}
              <path d="M 111 28 L 180 28" stroke="var(--accent-primary)" strokeWidth="2.5" strokeDasharray="6 4" className="animate-stream-dash" />
              <path d="M 280 28 L 349 28" stroke="var(--accent-primary)" strokeWidth="2.5" strokeDasharray="6 4" className="animate-stream-dash" />
              <circle cx="145" cy="28" r="3.5" fill="var(--accent-text)" />
              <circle cx="315" cy="28" r="3.5" fill="var(--accent-text)" />
            </svg>
          </div>
        </div>
      )}

      {/* Tab 2: Files Vault Pane */}
      {activeTab === "vault" && (
        <div className="p-5 sm:p-6 bg-[var(--bg-main)] space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[var(--border-color)] pb-3 text-xs text-[var(--text-muted)]">
            <span className="font-bold text-sm text-[var(--text-main)]">File Vault (Up to 500 MB per file)</span>
            <span className="font-medium text-[var(--accent-text)]">No sign-up required</span>
          </div>

          <div className="space-y-3">
            {/* Live Upload Progress Item */}
            <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-2.5">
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
                      340.2 MB · Direct high-speed upload
                    </div>
                  </div>
                </div>
                <span className="font-semibold text-xs text-[var(--accent-text)] shrink-0">
                  84% · Fast
                </span>
              </div>
              {/* Animated Progress Bar */}
              <div className="w-full h-2 rounded-full bg-[var(--bg-main)] overflow-hidden">
                <div className="h-full bg-[var(--accent-primary)] rounded-full w-[84%] animate-shimmer" />
              </div>
              <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                <span>285 MB of 340 MB uploaded</span>
                <span className="text-[var(--accent-text)] font-medium">Ready in 3 seconds</span>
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
              <button
                type="button"
                onClick={handleCopySample}
                aria-label="Copy file download link"
                className="px-3 py-1.5 rounded-lg bg-[var(--bg-main)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-main)] text-xs font-semibold shrink-0 cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{copiedLink ? "Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-dashed border-[var(--border-color)] text-center text-xs text-[var(--text-muted)] bg-[var(--bg-surface)]/50">
            Drag and drop videos, photos, PDFs, or archives up to 500 MB to share with anyone
          </div>
        </div>
      )}

      {/* Tab 3: Device Bridge QR Pane with Animated Laser Scan */}
      {activeTab === "qr" && (
        <div className="p-6 sm:p-8 bg-[var(--bg-main)] flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-8 text-center sm:text-left">
          <div className="relative p-3.5 rounded-2xl bg-white text-black shadow-lg shrink-0 overflow-hidden">
            <QrCode className="w-28 h-28" aria-hidden="true" />
            {/* Animated Laser Scanning Beam */}
            <div className="absolute left-0 right-0 top-0 h-1 bg-emerald-500 shadow-sm animate-scanline" />
          </div>
          <div className="space-y-3 max-w-sm">
            <div className="text-base font-bold text-[var(--text-main)]">
              Send Anything Between Phone &amp; PC
            </div>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Open your phone camera to scan this code. Your phone and laptop connect to the exact same room instantly. No WhatsApp, no cables, no emailing yourself.
            </p>
            <div>
              <button
                type="button"
                onClick={handleCopySample}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-xs font-semibold text-[var(--text-main)] cursor-pointer transition-colors"
              >
                <Copy className="w-3.5 h-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{copiedLink ? "Workspace Link Copied!" : "Copy Room Link"}</span>
              </button>
            </div>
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
                    /projects/{space.slug}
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

export function LandingPage({ defaultSlug }: LandingPageProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const { recentSpaces, removeRecentSpace, togglePin, clearRecentSpaces } =
    useRecentSpaces();

  const [slugInput, setSlugInput] = useState<string>("");
  const [suggestedSlug, setSuggestedSlug] = useState<string>(defaultSlug);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [isRecentModalOpen, setIsRecentModalOpen] = useState<boolean>(false);

  const effectivePreviewSlug = useMemo(() => {
    const cleaned = sanitizeSlug(slugInput);
    return cleaned || suggestedSlug || "team-notes";
  }, [slugInput, suggestedSlug]);

  const navigateToSpace = useCallback((rawSlug: string) => {
    const cleaned = sanitizeSlug(rawSlug) || generateSlug();
    router.push(`/projects/${cleaned}`);
  }, [router]);

  const handleOpenCustomSpace = useCallback(() => {
    const cleaned = sanitizeSlug(slugInput);
    navigateToSpace(cleaned || suggestedSlug);
  }, [slugInput, suggestedSlug, navigateToSpace]);

  const handleHeroFormSubmit = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    handleOpenCustomSpace();
  }, [handleOpenCustomSpace]);

  const handleRandomSpace = useCallback(() => {
    const fresh = generateSlug();
    router.push(`/projects/${fresh}`);
  }, [router]);

  const handleShufflePlaceholder = useCallback(() => {
    const fresh = generateSlug();
    setSuggestedSlug(fresh);
    setSlugInput(fresh);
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
              100% Free • No Login
            </span>
          </div>

          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-muted)]">
            <a href="#how-it-works" className="py-1 hover:text-[var(--text-main)] transition-colors">
              How It Works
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
              title="Create a new workspace instantly"
            >
              <span>New Space</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Hero Section: Welcoming, Clear, Human */}
        <section className="pt-12 pb-14 sm:pt-16 sm:pb-20 max-w-5xl mx-auto px-4 sm:px-6 text-center">
          {/* Main Headline */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[var(--text-main)] leading-[1.15] mb-4 text-balance">
            Share notes and big files in seconds.
          </h1>

          {/* Subtitle */}
          <p className="max-w-xl mx-auto text-sm sm:text-base text-[var(--text-muted)] leading-relaxed mb-8 text-pretty">
            No sign-up, no passwords, no apps. Just open a link, start typing, and drop files up to 500 MB.
          </p>

          {/* User-Friendly Room Launcher Bar */}
          <form
            onSubmit={handleHeroFormSubmit}
            className="max-w-xl mx-auto p-1.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] shadow-md focus-within:border-[var(--accent-primary)] transition-colors flex flex-col sm:flex-row items-stretch sm:items-center gap-2 mb-3"
          >
            <div className="flex-1 flex items-center px-3.5 min-h-[46px] bg-[var(--bg-main)] rounded-xl border border-[var(--border-color)] sm:border-transparent">
              <span className="text-xs text-[var(--text-muted)] select-none shrink-0 pr-1 font-mono">
                filesp.pages.dev/projects/
              </span>
              <input
                ref={inputRef}
                type="text"
                value={slugInput}
                onChange={(e) => setSlugInput(e.target.value)}
                placeholder={suggestedSlug}
                aria-label="Name your workspace"
                className="w-full bg-transparent text-xs sm:text-sm text-[var(--text-main)] placeholder-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleShufflePlaceholder}
                title="Generate another name"
                aria-label="Generate another name"
                className="text-[var(--text-muted)] hover:text-[var(--text-main)] p-2 min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer rounded-lg transition-colors"
              >
                <Shuffle className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="submit"
                variant="primary"
                size="md"
                className="flex-1 sm:flex-initial !px-5 !py-2.5 min-h-[44px] !text-xs !font-bold rounded-xl"
                iconRight={<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
              >
                Start Space
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="!px-3.5 !py-2.5 min-h-[44px] !text-xs rounded-xl"
                onClick={handleRandomSpace}
                title="Open random space"
                aria-label="Open random space"
              >
                <Zap className="w-4 h-4 text-[var(--accent-text)]" aria-hidden="true" />
              </Button>
            </div>
          </form>

          {/* Quick Ideas */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs text-[var(--text-muted)] mb-10">
            <span className="text-xs">Quick ideas:</span>
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.slug}
                type="button"
                onClick={() => navigateToSpace(preset.slug)}
                className="px-2.5 py-1 min-h-[28px] inline-flex items-center rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] hover:border-[var(--accent-primary)] text-[var(--text-main)] hover:text-[var(--accent-text)] text-xs transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Interactive Workbench Simulator */}
          <InteractiveWorkbench previewSlug={effectivePreviewSlug} />
        </section>

        {/* Section 2: How It Works (Simple 3 Steps for Normal Users) */}
        <section id="how-it-works" className="py-16 border-t border-b border-[var(--border-color)] bg-[var(--bg-surface)]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <header className="space-y-2 text-center max-w-xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-main)]">
                Three simple steps. No friction.
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Everything works right inside your web browser. Nothing to install, no sign-up screens.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="p-6 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2.5 text-left">
                <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--badge-bg)] text-[var(--accent-text)]">01</span>
                  <span>Pick a Name or Click New</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Type any name like <code className="font-mono text-[11px] text-[var(--text-main)]">/projects/trip-photos</code> or click New Space to get an instant link.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2.5 text-left">
                <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--badge-bg)] text-[var(--accent-text)]">02</span>
                  <span>Type Notes &amp; Drop Files</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Write checklists, notes, or ideas. Drag and drop photos, documents, videos, or archives up to 500 MB each.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-main)] border border-[var(--border-color)] space-y-2.5 text-left">
                <h3 className="font-bold text-base text-[var(--text-main)] flex items-center gap-2">
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-[var(--badge-bg)] text-[var(--accent-text)]">03</span>
                  <span>Share the Link with Anyone</span>
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Send the link to friends, family, or classmates. They open the link and see everything live immediately.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Section 3: What You Can Do (Real Everyday Use Cases) */}
        <section id="features" className="py-16 border-b border-[var(--border-color)] bg-[var(--bg-main)]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-10">
            <header className="space-y-2 text-center max-w-xl mx-auto">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-main)]">
                Simple tools for fast, private sharing.
              </h2>
              <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                Whether you need to send a video to your phone or take meeting notes with friends.
              </p>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-[var(--accent-text)] w-fit">
                  <Smartphone className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  Phone to Computer Transfer
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Tired of emailing files to yourself or using WhatsApp Web? Just scan the room QR code with your phone camera to transfer videos, photos, or text straight to your PC.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 w-fit">
                  <HardDrive className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  Send Huge Files (500 MB)
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Email attachments stop at 25 MB. With FileShare, you can drop big video recordings, large ZIP files, high-res photos, and slide decks up to 500 MB with direct download links.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 w-fit">
                  <Users className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  Live Shared Notepad
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Take notes together in real time during phone calls, group study, or planning sessions. When one person types or edits, everyone sees it on their screen instantly.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 w-fit">
                  <Lock className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  Optional Password Lock
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Sharing sensitive documents or private notes? Click Lock Space in the top bar to protect your room with a password in one click. Only people with your password can view it.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 w-fit">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  One-Click Clean Up
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Paste messy text, lists, or notes. Press Cmd+Shift+F or click Format to tidy up bullet points, headings, checklists, and extra spaces automatically.
                </p>
              </article>

              <article className="p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-3">
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 w-fit">
                  <Shield className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-bold text-base text-[var(--text-main)]">
                  Zero Accounts or Tracking
                </h3>
                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  We don&apos;t ask for your email, we don&apos;t spam your inbox, and we don&apos;t track you across the web. When you&apos;re done, simply close the browser tab.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* Section 4: Technical FAQ Accordion */}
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
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    id={`faq-btn-${idx}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${idx}`}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-xs sm:text-sm font-semibold text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] cursor-pointer transition-colors"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${
                        isOpen ? "rotate-180 text-[var(--accent-text)]" : "text-[var(--text-muted)]"
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${idx}`}
                      role="region"
                      aria-labelledby={`faq-btn-${idx}`}
                      className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 5: Launch Colophon Banner */}
        <section className="py-16 border-t border-[var(--border-color)] bg-[var(--bg-surface)] text-center">
          <div className="max-w-lg mx-auto px-4 space-y-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-main)]">
              Ready to share? Open a space now.
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
              No forms, no passwords required, completely free. Start taking notes or sharing files in under 2 seconds.
            </p>
            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <Button
                variant="primary"
                size="md"
                className="!px-6 !py-3 rounded-xl !text-xs font-bold"
                icon={<Zap className="w-4 h-4" aria-hidden="true" />}
                onClick={handleRandomSpace}
              >
                Create Instant Space
              </Button>
              <Link href="/projects">
                <Button variant="secondary" size="md" className="!px-5 !py-3 rounded-xl !text-xs">
                  Browse Workspaces
                </Button>
              </Link>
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
