"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Columns2,
  Copy,
  Download,
  Eye,
  FileArchive,
  FileCode2,
  FileText,
  FileVideo,
  FolderOpen,
  LockKeyhole,
  Pencil,
  QrCode,
  Smartphone,
  UploadCloud,
} from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { showToast } from "@/components/ui/Toast";

type ViewMode = "split" | "preview" | "write";
type ScenarioId = "meeting" | "transfer" | "study";

interface DemoFile {
  name: string;
  size: string;
  ext: string;
  kind: "pdf" | "video" | "archive" | "code";
}

interface Scenario {
  id: ScenarioId;
  label: string;
  prefix: string;
  docTitle: string;
  content: string;
  files: DemoFile[];
}

const SCENARIOS: Scenario[] = [
  {
    id: "meeting",
    label: "Meeting notes",
    prefix: "sync",
    docTitle: "Product sync",
    content: `# Product sync — Thursday
- [x] Finalize onboarding copy
- [x] Attach Q1 slides PDF
- [ ] Send summary link to Priya

> One link keeps the agenda, tasks, and files together.`,
    files: [
      { name: "Q1-Roadmap-Slides.pdf", size: "4.8 MB", ext: "PDF", kind: "pdf" },
      { name: "Brand-Assets.zip", size: "42.3 MB", ext: "ZIP", kind: "archive" },
      { name: "api-notes.json", size: "18 KB", ext: "JSON", kind: "code" },
    ],
  },
  {
    id: "transfer",
    label: "Phone to PC",
    prefix: "handoff",
    docTitle: "Phone handoff",
    content: `# From my phone
Uploaded on mobile browser — ready to open on laptop.

- [x] Travel video clip (340 MB)
- [ ] Download invoice PDF before Friday`,
    files: [
      { name: "Goa-Trip-4K.mp4", size: "340.2 MB", ext: "MP4", kind: "video" },
      { name: "Hotel-Invoice.pdf", size: "1.4 MB", ext: "PDF", kind: "pdf" },
    ],
  },
  {
    id: "study",
    label: "Study group",
    prefix: "study",
    docTitle: "Exam packet",
    content: `# Chemistry study packet
- [x] Upload chapter 6 summary
- [ ] Add lab dataset archive
- [ ] Mark tricky questions before 6 PM

> Scan the QR code to review on your phone.`,
    files: [
      { name: "Chapter-6-Summary.pdf", size: "3.1 MB", ext: "PDF", kind: "pdf" },
      { name: "Lab-Data-Set.zip", size: "118.4 MB", ext: "ZIP", kind: "archive" },
    ],
  },
];

function FileKindIcon({ kind }: { kind: DemoFile["kind"] }) {
  const cls = "h-4 w-4 shrink-0 text-[var(--hp-muted)]";
  if (kind === "video") return <FileVideo className={cls} aria-hidden="true" />;
  if (kind === "archive") return <FileArchive className={cls} aria-hidden="true" />;
  if (kind === "code") return <FileCode2 className={cls} aria-hidden="true" />;
  return <FileText className={cls} aria-hidden="true" />;
}

function toggleTaskLine(source: string, lineIndex: number): string {
  const lines = source.split("\n");
  const target = lines[lineIndex];
  if (typeof target !== "string") return source;
  if (/^\s*-\s+\[\s\]\s*/.test(target)) {
    lines[lineIndex] = target.replace(/^(\s*-\s+\[)\s(\]\s*)/, "$1x$2");
  } else if (/^\s*-\s+\[[xX]\]\s*/.test(target)) {
    lines[lineIndex] = target.replace(/^(\s*-\s+\[)[xX](\]\s*)/, "$1 $2");
  }
  return lines.join("\n");
}

function InlineRenderedNote({
  content,
  onToggleLine,
}: {
  content: string;
  onToggleLine: (lineIndex: number) => void;
}) {
  const lines = useMemo(() => content.split("\n"), [content]);

  return (
    <div className="space-y-2.5 text-[13.5px] leading-[1.6] text-[var(--hp-body)]">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-1" aria-hidden="true" />;

        if (trimmed.startsWith("# ")) {
          return (
            <h3
              key={index}
              className="border-b border-[var(--hp-border)] pb-2 text-[17px] font-semibold tracking-[-0.015em] text-[var(--hp-ink)]"
            >
              {trimmed.slice(2)}
            </h3>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h4
              key={index}
              className="pt-1 text-[14px] font-semibold tracking-[-0.01em] text-[var(--hp-ink)]"
            >
              {trimmed.slice(3)}
            </h4>
          );
        }

        const taskMatch = line.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x";
          return (
            <label
              key={index}
              className="flex cursor-pointer items-start gap-2.5 py-0.5 transition-colors hover:text-[var(--hp-ink)]"
            >
              <span className="relative mt-[3px] flex h-4 w-4 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleLine(index)}
                  className="peer h-4 w-4 cursor-pointer appearance-none rounded-[4px] border border-[var(--hp-border-strong)] bg-[var(--hp-panel-inset)] transition-colors checked:border-[var(--hp-accent)] checked:bg-[var(--hp-accent)]"
                />
                {checked && (
                  <Check
                    className="pointer-events-none absolute h-3 w-3 text-[var(--hp-on-accent)]"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className={
                  checked
                    ? "line-through decoration-[var(--hp-faint)] text-[var(--hp-faint)]"
                    : "text-[var(--hp-ink)]"
                }
              >
                {taskMatch[2]}
              </span>
            </label>
          );
        }

        if (trimmed.startsWith("- ")) {
          return (
            <div key={index} className="flex items-start gap-2.5 pl-1">
              <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[var(--hp-faint)]" aria-hidden="true" />
              <span>{trimmed.slice(2)}</span>
            </div>
          );
        }

        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="mt-3 border-l-2 border-[var(--hp-accent)] pl-3.5 text-[13px] text-[var(--hp-muted)]"
            >
              {trimmed.slice(2)}
            </blockquote>
          );
        }

        return (
          <p key={index} className="text-[var(--hp-muted)]">
            {line}
          </p>
        );
      })}
    </div>
  );
}

/** Clean vector QR graphic for offline-safe, crisp Retina preview (black-on-white for authentic QR visual). */
function CrispQrPattern({ className = "h-24 w-24" }: { className?: string }) {
  const matrix = [
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,0,0,1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,1,0,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,1,0,0,1,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,1,1,0,0,0,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,1,0,1,1,0,0,1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [0,0,0,0,0,0,0,0,0,1,0,1,1,0,0,0,0,0,0,0,0],
    [1,1,0,1,1,0,1,1,0,0,1,0,1,1,0,1,0,1,1,0,1],
    [0,0,1,0,1,1,0,0,1,1,0,1,0,0,1,0,1,0,0,1,0],
    [1,0,1,1,0,0,1,0,1,0,1,0,1,0,1,1,0,1,0,1,1],
    [0,1,0,0,1,1,0,1,0,1,0,1,1,1,0,0,1,0,1,0,0],
    [1,1,0,1,0,1,1,0,1,0,1,0,0,0,1,1,0,1,1,0,1],
    [0,0,0,0,0,0,0,0,1,1,0,1,0,1,0,0,1,0,0,1,0],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,0,1,0,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,1,1,0,0,0,1,0,1,0],
    [1,0,1,1,1,0,1,0,1,1,1,0,0,0,1,1,0,1,1,0,1],
    [1,0,1,1,1,0,1,0,1,0,0,1,1,0,1,0,1,0,0,1,0],
    [1,0,1,1,1,0,1,0,0,1,1,0,0,1,0,1,1,1,0,1,1],
    [1,0,0,0,0,0,1,0,1,0,1,1,0,0,1,0,0,0,1,0,0],
    [1,1,1,1,1,1,1,0,1,1,0,0,1,1,0,1,1,0,1,1,1],
  ];

  return (
    <svg
      viewBox="0 0 21 21"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect width="21" height="21" fill="#ffffff" />
      {matrix.flatMap((row, y) =>
        row.map((cell, x) =>
          cell ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="#0e1116" /> : null
        )
      )}
    </svg>
  );
}

/** Faithful, hairline-precision interactive FileShare workspace frame for the hero. */
export interface HomepageHeroShowcaseProps {
  previewSlug: string;
  onSaveDraft: (content: string, prefix?: string) => Promise<void> | void;
  onPickFile: () => void;
  savingDraft?: boolean;
}

export function HomepageHeroShowcase({
  previewSlug,
  onSaveDraft,
  onPickFile,
  savingDraft = false,
}: HomepageHeroShowcaseProps) {
  const [scenarioId, setScenarioId] = useState<ScenarioId>("meeting");
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [draft, setDraft] = useState<string>(SCENARIOS[0].content);
  const [edited, setEdited] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const scenario = useMemo(
    () => SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  const selectScenario = (next: Scenario) => {
    setScenarioId(next.id);
    setDraft(next.content);
    setEdited(false);
  };

  const handleCopyPreviewUrl = async () => {
    const ok = await copyToClipboard(`${window.location.origin}/s/${previewSlug}`);
    if (!ok) {
      showToast("Could not copy link", "error");
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="hp-frame overflow-hidden rounded-2xl text-left">
      {/* Faithful top bar — single bottom hairline, zero nested card chrome */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hp-border)] bg-[var(--hp-panel-elevated)]/65 px-3.5 py-2.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          {/* Quiet monochrome window dots */}
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--hp-border-strong)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--hp-border-strong)]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--hp-border-strong)]" />
          </div>

          <span className="hidden h-4 w-px bg-[var(--hp-border)] sm:inline-block" aria-hidden="true" />

          {/* Active workspace slug */}
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hp-accent)]" aria-hidden="true" />
            <span className="truncate font-mono text-xs text-[var(--hp-ink)] max-w-[165px] sm:max-w-[230px]">
              <span className="text-[var(--hp-faint)]">filesp.pages.dev/s/</span>
              {previewSlug}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* View mode segmented switcher */}
          <div
            role="tablist"
            aria-label="Preview editor view"
            className="flex items-center rounded-lg bg-[var(--hp-panel-inset)] p-0.5 text-[11px]"
          >
            {(
              [
                { id: "write", label: "Edit", icon: Pencil },
                { id: "split", label: "Split", icon: Columns2, desktopOnly: true },
                { id: "preview", label: "Preview", icon: Eye },
              ] as const
            ).map(({ id, label, icon: Icon, ...rest }) => {
              const desktopOnly = "desktopOnly" in rest && rest.desktopOnly;
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewMode(id)}
                  className={`${desktopOnly ? "hidden sm:inline-flex" : "inline-flex"} cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors ${
                    active
                      ? "bg-[var(--hp-panel-elevated)] text-[var(--hp-ink)] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      : "text-[var(--hp-muted)] hover:text-[var(--hp-ink)]"
                  }`}
                >
                  <Icon className="h-3 w-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopyPreviewUrl}
            title="Copy example link"
            aria-label="Copy example link"
            className="hidden h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[var(--hp-muted)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)] sm:inline-flex"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--hp-accent-ink)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Underline scenario strip — no noisy pill boxes */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hp-border)] px-3.5 sm:px-4">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
          {SCENARIOS.map((item) => {
            const active = scenarioId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectScenario(item)}
                className={`relative shrink-0 cursor-pointer py-2.5 text-xs font-medium transition-colors ${
                  active ? "text-[var(--hp-ink)]" : "text-[var(--hp-muted)] hover:text-[var(--hp-ink)]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--hp-accent)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={savingDraft}
          onClick={() => void onSaveDraft(draft, scenario.prefix)}
          className="hidden cursor-pointer items-center gap-1 py-2 text-xs font-medium text-[var(--hp-accent-ink)] transition-opacity hover:opacity-80 disabled:opacity-50 sm:inline-flex"
        >
          <span>{savingDraft ? "Creating..." : edited ? "Save edits to live link" : "Open as live link"}</span>
          <ArrowRight className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      {/* Main Workspace Canvas: single vertical hairline divider between editor and files */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Markdown + Rendered Preview */}
        <div className="min-w-0 lg:col-span-8 lg:border-r lg:border-[var(--hp-border)]">
          <div
            className={`grid min-h-[290px] sm:min-h-[320px] ${
              viewMode === "split" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {/* Raw Markdown Pane */}
            {(viewMode === "write" || viewMode === "split") && (
              <div
                className={`${
                  viewMode === "split"
                    ? "hidden border-r border-[var(--hp-border)] sm:flex"
                    : "flex"
                } flex-col bg-[var(--hp-panel-inset)]`}
              >
                <div className="flex items-center justify-between px-4 pt-3 text-[11px] font-mono text-[var(--hp-faint)]">
                  <span>markdown</span>
                  <span>{draft.length} chars</span>
                </div>
                <textarea
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setEdited(true);
                  }}
                  aria-label="Interactive sample Markdown editor"
                  spellCheck={false}
                  className="h-full min-h-[245px] w-full flex-1 resize-none bg-transparent px-4 py-3 font-mono text-[12.5px] leading-[1.7] text-[var(--hp-body)] focus:outline-none"
                />
              </div>
            )}

            {/* Live Rendered Preview Pane */}
            {(viewMode === "preview" || viewMode === "split") && (
              <div className="flex flex-col bg-[var(--hp-panel)] px-5 py-4 sm:px-6 sm:py-5">
                <div className="mb-3 flex items-center justify-between text-[11px] font-mono text-[var(--hp-faint)]">
                  <span>live preview</span>
                  <span>{edited ? "modified" : "interactive"}</span>
                </div>
                <InlineRenderedNote
                  content={draft}
                  onToggleLine={(lineIndex) => {
                    setDraft((prev) => toggleTaskLine(prev, lineIndex));
                    setEdited(true);
                  }}
                />
                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={() => void onSaveDraft(draft, scenario.prefix)}
                  className="mt-5 inline-flex cursor-pointer items-center gap-1 self-start text-xs font-medium text-[var(--hp-accent-ink)] hover:underline sm:hidden"
                >
                  <span>{savingDraft ? "Creating..." : "Open as live link"}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Clean File Vault Sidebar — horizontal hairline rows, zero box soup */}
        <div className="flex flex-col justify-between border-t border-[var(--hp-border)] bg-[var(--hp-panel-inset)]/60 lg:col-span-4 lg:border-t-0">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--hp-border)] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--hp-ink)]">
                <FolderOpen className="h-3.5 w-3.5 text-[var(--hp-muted)]" aria-hidden="true" />
                <span>Files</span>
                <span className="font-mono text-[11px] text-[var(--hp-faint)]">
                  {scenario.files.length}
                </span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--hp-faint)]">
                500 MB max
              </span>
            </div>

            <ul className="m-0 list-none divide-y divide-[var(--hp-border)] p-0">
              {scenario.files.map((file) => (
                <li
                  key={file.name}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[var(--hp-panel-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileKindIcon kind={file.kind} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-[var(--hp-ink)]">
                        {file.name}
                      </p>
                      <p className="font-mono text-[11px] text-[var(--hp-faint)] tabular-nums">
                        {file.size} · {file.ext}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[var(--hp-faint)]" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={onPickFile}
            className="flex w-full cursor-pointer items-center justify-center gap-2 border-t border-dashed border-[var(--hp-border-strong)] px-4 py-3.5 text-xs font-medium text-[var(--hp-muted)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)]"
          >
            <UploadCloud className="h-3.5 w-3.5 text-[var(--hp-accent-ink)]" aria-hidden="true" />
            <span>Drop or upload a real file</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Chapter 1 Visual: Markdown source alongside rendered Mermaid-style flow & syntax snippet. */
export function HomepageNotesVisual() {
  return (
    <div className="hp-frame overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-[var(--hp-border)] bg-[var(--hp-panel-elevated)]/65 px-4 py-2.5 text-[11px] font-mono text-[var(--hp-faint)]">
        <span>/s/release-checklist</span>
        <span className="flex items-center gap-1.5 text-[var(--hp-muted)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--hp-accent)]" aria-hidden="true" />
          synced
        </span>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--hp-border)] sm:grid-cols-12 sm:divide-x sm:divide-y-0">
        {/* Compact Code + Mermaid Source */}
        <div className="bg-[var(--hp-panel-inset)] p-5 font-mono text-[12px] leading-[1.75] sm:col-span-5">
          <p className="mb-3 text-[10px] uppercase tracking-[0.08em] text-[var(--hp-faint)]">
            source.md
          </p>
          <div className="space-y-0.5 text-[var(--hp-muted)]">
            <p><span className="text-[var(--hp-ink)]">## Release flow</span></p>
            <p className="pt-1"><span className="text-[var(--hp-code-com)]">```mermaid</span></p>
            <p><span className="text-[var(--hp-code-key)]">flowchart</span> LR</p>
            <p className="pl-3">Draft <span className="text-[var(--hp-faint)]">--&gt;</span> Review</p>
            <p className="pl-3">Review <span className="text-[var(--hp-faint)]">--&gt;</span> Share</p>
            <p><span className="text-[var(--hp-code-com)]">```</span></p>
            <p className="pt-2"><span className="text-[var(--hp-code-str)]">- [x]</span> Attach PDF</p>
            <p><span className="text-[var(--hp-code-fn)]">- [ ]</span> Lock link</p>
          </div>
        </div>

        {/* Crisp Rendered Output */}
        <div className="bg-[var(--hp-panel)] p-5 sm:col-span-7 sm:p-6">
          <p className="mb-3 text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--hp-faint)]">
            rendered preview
          </p>
          <h4 className="text-[15px] font-semibold tracking-[-0.01em] text-[var(--hp-ink)]">
            Release flow
          </h4>

          {/* Clean Mermaid-style diagram rendered in semantic theme SVG */}
          <div className="mt-4 rounded-xl border border-[var(--hp-border)] bg-[var(--hp-panel-inset)] px-4 py-5">
            <svg
              viewBox="0 0 360 64"
              className="h-auto w-full"
              fill="none"
              role="img"
              aria-label="Diagram showing Draft connected to Review connected to Share"
            >
              <rect x="4" y="14" width="90" height="36" rx="8" stroke="var(--hp-border-strong)" fill="var(--hp-panel)" strokeWidth="1.2" />
              <text x="49" y="36" textAnchor="middle" fill="var(--hp-ink)" fontSize="12" fontWeight="500">Draft</text>

              <line x1="94" y1="32" x2="128" y2="32" stroke="var(--hp-faint)" strokeWidth="1.2" />
              <path d="M124 27.5L129.5 32L124 36.5" stroke="var(--hp-faint)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

              <rect x="132" y="14" width="96" height="36" rx="8" stroke="var(--hp-accent-border)" fill="var(--hp-accent-soft)" strokeWidth="1.2" />
              <text x="180" y="36" textAnchor="middle" fill="var(--hp-accent-ink)" fontSize="12" fontWeight="500">Review</text>

              <line x1="228" y1="32" x2="262" y2="32" stroke="var(--hp-faint)" strokeWidth="1.2" />
              <path d="M258 27.5L263.5 32L258 36.5" stroke="var(--hp-faint)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />

              <rect x="266" y="14" width="90" height="36" rx="8" stroke="var(--hp-border-strong)" fill="var(--hp-panel)" strokeWidth="1.2" />
              <text x="311" y="36" textAnchor="middle" fill="var(--hp-ink)" fontSize="12" fontWeight="500">Share</text>
            </svg>
          </div>

          {/* Code Highlight Hint */}
          <div className="mt-4 flex items-center justify-between border-t border-[var(--hp-border)] pt-3 text-[12px] text-[var(--hp-muted)]">
            <span className="flex items-center gap-2">
              <Check className="h-3.5 w-3.5 text-[var(--hp-accent-ink)]" aria-hidden="true" />
              Attach PDF
            </span>
            <span className="font-mono text-[11px] text-[var(--hp-faint)]">Export: .md · .html · PDF</span>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Chapter 2 Visual: Realistic streaming upload queue & vault inspector. */
export function HomepageFilesVisual() {
  return (
    <div className="hp-frame overflow-hidden rounded-2xl">
      <div className="flex items-center justify-between border-b border-[var(--hp-border)] bg-[var(--hp-panel-elevated)]/65 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-medium text-[var(--hp-ink)]">
          <FolderOpen className="h-3.5 w-3.5 text-[var(--hp-muted)]" aria-hidden="true" />
          <span>Workspace files</span>
          <span className="font-mono text-[11px] text-[var(--hp-faint)]">3</span>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--hp-faint)]">
          streamed · 500 MB cap
        </span>
      </div>

      <div className="divide-y divide-[var(--hp-border)] bg-[var(--hp-panel)]">
        {/* Active streaming upload */}
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <FileVideo className="h-4 w-4 shrink-0 text-[var(--hp-accent-ink)]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-[13.5px] font-medium text-[var(--hp-ink)]">
                  Product-Demo-Cut.mp4
                </p>
                <p className="font-mono text-[11px] text-[var(--hp-muted)] tabular-nums">
                  231.2 MB of 340.0 MB · 14.2 MB/s · 8s left
                </p>
              </div>
            </div>
            <span className="shrink-0 font-mono text-xs font-medium text-[var(--hp-accent-ink)] tabular-nums">
              68%
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hp-panel-inset)]">
            <div className="h-full w-[68%] rounded-full bg-[var(--hp-accent)]" />
          </div>
        </div>

        {/* Completed PDF */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <FileText className="h-4 w-4 shrink-0 text-[var(--hp-muted)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-medium text-[var(--hp-ink)]">
                Workshop-Handout.pdf
              </p>
              <p className="font-mono text-[11px] text-[var(--hp-faint)] tabular-nums">
                12.4 MB · Ready to preview
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--hp-muted)]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            PDF
          </span>
        </div>

        {/* Completed ZIP */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <FileArchive className="h-4 w-4 shrink-0 text-[var(--hp-muted)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-medium text-[var(--hp-ink)]">
                Design-Exports.zip
              </p>
              <p className="font-mono text-[11px] text-[var(--hp-faint)] tabular-nums">
                84.6 MB · Ready to download
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-[var(--hp-muted)]">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            ZIP
          </span>
        </div>
      </div>

      {/* Accepted types footer — honest upfront constraints */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hp-border)] bg-[var(--hp-panel-inset)] px-4 py-3 text-[11px] text-[var(--hp-faint)] sm:px-5">
        <span className="font-mono">PDF · MP4 · MOV · ZIP · PNG · DOCX · TXT · JSON</span>
        <span className="text-[var(--hp-muted)]">Download all as ZIP</span>
      </div>
    </div>
  );
}

/** Chapter 3 Visual: Crisp Laptop ↔ Phone cross-device handoff diagram. */
export function HomepageHandoffVisual() {
  return (
    <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-4">
      {/* Desktop workspace with open QR popover */}
      <div className="hp-frame overflow-hidden rounded-2xl md:col-span-7">
        <div className="flex items-center justify-between border-b border-[var(--hp-border)] bg-[var(--hp-panel-elevated)]/65 px-4 py-2.5 text-[11px] font-mono text-[var(--hp-muted)]">
          <span>Laptop · /s/trip-plan</span>
          <span className="inline-flex items-center gap-1 text-[var(--hp-accent-ink)]">
            <QrCode className="h-3 w-3" aria-hidden="true" />
            QR open
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 bg-[var(--hp-panel)] p-5 sm:grid-cols-12 sm:items-center sm:p-6">
          <div className="space-y-3 sm:col-span-7">
            <h4 className="text-[15px] font-semibold text-[var(--hp-ink)]">
              Weekend itinerary
            </h4>
            <p className="text-[13px] leading-relaxed text-[var(--hp-muted)]">
              Boarding passes and route notes live in the same workspace link.
            </p>
            <div className="space-y-1.5 border-t border-[var(--hp-border)] pt-3 font-mono text-[11px] text-[var(--hp-muted)]">
              <div className="flex items-center justify-between">
                <span>Flight-Tickets.pdf</span>
                <span className="text-[var(--hp-faint)]">1.8 MB</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Hotel-Booking.png</span>
                <span className="text-[var(--hp-faint)]">940 KB</span>
              </div>
            </div>
          </div>

          {/* Crisp QR popover */}
          <div className="flex flex-col items-center rounded-xl border border-[var(--hp-border)] bg-[var(--hp-panel-inset)] p-3.5 sm:col-span-5">
            <div className="rounded-lg bg-white p-2">
              <CrispQrPattern className="h-24 w-24" />
            </div>
            <p className="mt-2 font-mono text-[10px] text-[var(--hp-faint)]">
              scan to open link
            </p>
          </div>
        </div>
      </div>

      {/* Subtle hairline connector */}
      <div className="flex items-center justify-center gap-2 md:col-span-2 md:flex-col">
        <span className="h-px w-8 bg-[var(--hp-border-strong)] md:h-px md:w-full" aria-hidden="true" />
        <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--hp-faint)]">
          same url
        </span>
        <span className="h-px w-8 bg-[var(--hp-border-strong)] md:h-px md:w-full" aria-hidden="true" />
      </div>

      {/* Proportioned mobile phone frame */}
      <div className="mx-auto w-full max-w-[230px] md:col-span-3 md:max-w-none">
        <div className="hp-frame overflow-hidden rounded-[26px] p-2">
          <div className="overflow-hidden rounded-[19px] border border-[var(--hp-border)] bg-[var(--hp-panel-inset)]">
            {/* Notch bar */}
            <div className="flex items-center justify-between border-b border-[var(--hp-border)] px-3.5 py-2 text-[10px] font-mono text-[var(--hp-muted)]">
              <span className="inline-flex items-center gap-1">
                <Smartphone className="h-3 w-3 text-[var(--hp-accent-ink)]" aria-hidden="true" />
                Mobile
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--hp-accent)]" aria-hidden="true" />
            </div>

            <div className="space-y-3 p-3.5">
              <div>
                <p className="font-mono text-[10px] text-[var(--hp-faint)]">/s/trip-plan</p>
                <p className="mt-1 text-[13px] font-semibold text-[var(--hp-ink)]">
                  Weekend itinerary
                </p>
              </div>
              <div className="divide-y divide-[var(--hp-border)] border-y border-[var(--hp-border)] text-[11px] text-[var(--hp-body)]">
                <div className="flex items-center justify-between py-2">
                  <span className="truncate pr-2">Flight-Tickets.pdf</span>
                  <Download className="h-3 w-3 shrink-0 text-[var(--hp-muted)]" aria-hidden="true" />
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="truncate pr-2">Hotel-Booking.png</span>
                  <Download className="h-3 w-3 shrink-0 text-[var(--hp-muted)]" aria-hidden="true" />
                </div>
              </div>
              <div className="flex items-center justify-center gap-1.5 rounded-lg bg-[var(--hp-accent-soft)] py-1.5 text-[11px] font-medium text-[var(--hp-accent-ink)]">
                <LockKeyhole className="h-3 w-3" aria-hidden="true" />
                <span>Synced via HTTPS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
