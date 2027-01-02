"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Columns2,
  Copy,
  Eye,
  FileArchive,
  FileText,
  FileVideo,
  FolderOpen,
  Pencil,
  UploadCloud,
} from "lucide-react";
import { copyToClipboard } from "@/lib/clipboard";
import { showToast } from "@/components/ui/Toast";
import { GlidingTabs } from "@/components/ui/GlidingTabs";

type ViewMode = "split" | "preview" | "write";
type ScenarioId = "meeting" | "transfer" | "study";

interface DemoFile {
  name: string;
  size: string;
  ext: string;
  kind: "pdf" | "video" | "archive" | "text";
}

interface Scenario {
  id: ScenarioId;
  label: string;
  prefix: string;
  content: string;
  files: DemoFile[];
}

const SCENARIOS: Scenario[] = [
  {
    id: "meeting",
    label: "Meeting notes",
    prefix: "sync",
    content: `# Thursday product sync
- [x] Finalize onboarding checklist
- [x] Attach Q1 deck PDF
- [ ] Share summary link with Priya

> Keep notes and attached files together under one link.`,
    files: [
      { name: "Q1-Roadmap-Slides.pdf", size: "4.8 MB", ext: "PDF", kind: "pdf" },
      { name: "Brand-Assets.zip", size: "42.3 MB", ext: "ZIP", kind: "archive" },
      { name: "agenda-notes.txt", size: "18 KB", ext: "TXT", kind: "text" },
    ],
  },
  {
    id: "transfer",
    label: "Phone to PC",
    prefix: "handoff",
    content: `# From my phone
Uploaded from mobile browser — ready to download on laptop.

- [x] Travel clip (340 MB)
- [ ] Download hotel invoice PDF`,
    files: [
      { name: "Trip-Clip-4K.mp4", size: "340.2 MB", ext: "MP4", kind: "video" },
      { name: "Hotel-Invoice.pdf", size: "1.4 MB", ext: "PDF", kind: "pdf" },
    ],
  },
  {
    id: "study",
    label: "Study group",
    prefix: "study",
    content: `# Chemistry study packet
- [x] Upload chapter 6 summary
- [ ] Add lab dataset archive
- [ ] Review questions before 6 PM

> Scan the QR code from a phone to open in seconds.`,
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

function renderInlineMarkdown(text: string): React.ReactNode {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = keyIdx++;
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(<strong key={key} className="font-semibold text-[var(--hp-ink)]">{token.slice(2, -2)}</strong>);
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      parts.push(<del key={key} className="line-through text-[var(--hp-faint)]">{token.slice(2, -2)}</del>);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(<code key={key} className="rounded bg-[var(--hp-accent-soft)] px-1.5 py-0.5 font-mono text-xs text-[var(--hp-accent-ink)]">{token.slice(1, -1)}</code>);
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(<em key={key} className="italic">{token.slice(1, -1)}</em>);
    }
    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts.length > 0 ? parts : text;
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
    <div className="space-y-2 text-sm text-[var(--hp-body)]">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={index} className="h-2" aria-hidden="true" />;

        if (trimmed.startsWith("# ")) {
          return (
            <h2
              key={index}
              className="border-b border-[var(--hp-border)] pb-2 text-xl font-semibold tracking-tight text-[var(--hp-ink)]"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </h2>
          );
        }

        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={index}
              className="pt-2 text-sm font-semibold tracking-tight text-[var(--hp-ink)]"
            >
              {renderInlineMarkdown(trimmed.slice(3))}
            </h3>
          );
        }

        const taskMatch = line.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x";
          return (
            <label
              key={index}
              className="flex cursor-pointer items-start gap-2 py-1 transition-colors hover:text-[var(--hp-ink)]"
            >
              <span className="relative mt-1 flex h-4 w-4 shrink-0 items-center justify-center">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleLine(index)}
                  className="peer h-4 w-4 cursor-pointer appearance-none rounded border border-[var(--hp-border-strong)] bg-[var(--hp-panel-inset)] transition-colors checked:border-[var(--hp-accent)] checked:bg-[var(--hp-accent)]"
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
                {renderInlineMarkdown(taskMatch[2])}
              </span>
            </label>
          );
        }

        if (trimmed.startsWith("- ")) {
          return (
            <div key={index} className="flex items-start gap-2 pl-2">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--hp-faint)]" aria-hidden="true" />
              <span>{renderInlineMarkdown(trimmed.slice(2))}</span>
            </div>
          );
        }

        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="mt-4 border-l-2 border-[var(--hp-accent)] pl-4 text-sm text-[var(--hp-muted)]"
            >
              {renderInlineMarkdown(trimmed.slice(2))}
            </blockquote>
          );
        }

        return (
          <p key={index} className="text-[var(--hp-muted)]">
            {renderInlineMarkdown(line)}
          </p>
        );
      })}
    </div>
  );
}

/** Interactive FileShare sample frame embedded in the hero. */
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
      {/* Top workspace chrome bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hp-border)] bg-[var(--hp-panel-elevated)]/70 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--hp-accent)]" aria-hidden="true" />
            <span className="truncate font-mono text-xs text-[var(--hp-ink)] max-w-[168px] sm:max-w-[260px]">
              <span className="text-[var(--hp-faint)]">filesp.pages.dev/s/</span>
              {previewSlug}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <GlidingTabs
            value={viewMode}
            onChange={setViewMode}
            ariaLabel="Preview editor view"
            options={[
              {
                value: "write",
                label: (
                  <>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </>
                ),
              },
              {
                value: "split",
                className: "hidden sm:inline-flex",
                label: (
                  <>
                    <Columns2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Split</span>
                  </>
                ),
              },
              {
                value: "preview",
                label: (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </>
                ),
              },
            ]}
          />

          <button
            type="button"
            onClick={handleCopyPreviewUrl}
            title="Copy example link"
            aria-label="Copy example link"
            className="hidden min-h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg text-[var(--hp-muted)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)] sm:inline-flex focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            {copied ? (
              <Check className="h-4 w-4 text-[var(--hp-accent-ink)]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Interactive scenario strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hp-border)] px-4 pb-2 sm:px-6 sm:pb-0">
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          {SCENARIOS.map((item) => {
            const active = scenarioId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectScenario(item)}
                className={`relative shrink-0 cursor-pointer min-h-11 sm:min-h-10 py-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                  active ? "text-[var(--hp-ink)]" : "text-[var(--hp-muted)] hover:text-[var(--hp-ink)]"
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--hp-accent)]"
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
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--hp-accent-border)] bg-[var(--hp-accent-soft)] px-3 py-1.5 min-h-11 sm:min-h-8 text-xs font-medium text-[var(--hp-accent-ink)] transition-colors hover:brightness-110 disabled:opacity-55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <span>{savingDraft ? "Creating..." : edited ? "Save edits to live link" : "Open as live link"}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Main Workspace Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-8 lg:border-r lg:border-[var(--hp-border)]">
          <div
            className={`grid min-h-[280px] sm:min-h-[312px] ${
              viewMode === "split" ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1"
            }`}
          >
            {(viewMode === "write" || viewMode === "split") && (
              <div
                className={`${
                  viewMode === "split"
                    ? "hidden border-r border-[var(--hp-border)] sm:flex"
                    : "flex"
                } flex-col bg-[var(--hp-panel-inset)]`}
              >
                <div className="flex items-center justify-between px-4 pt-4 text-xs font-mono text-[var(--hp-faint)]">
                  <span>notes source</span>
                  <span>{draft.length} chars</span>
                </div>
                <textarea
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setEdited(true);
                  }}
                  aria-label="Interactive sample note editor"
                  spellCheck={false}
                  className="h-full min-h-[232px] w-full flex-1 resize-none bg-transparent px-4 py-4 font-mono text-sm text-[var(--hp-body)] focus:outline-none"
                />
              </div>
            )}

            {(viewMode === "preview" || viewMode === "split") && (
              <div className="flex flex-col bg-[var(--hp-panel)] p-4 sm:p-6">
                <div className="mb-4 flex items-center justify-between text-xs font-mono text-[var(--hp-faint)]">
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
              </div>
            )}
          </div>
        </div>

        {/* File Panel Sample */}
        <div className="flex flex-col justify-between border-t border-[var(--hp-border)] bg-[var(--hp-panel-inset)]/70 lg:col-span-4 lg:border-t-0">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--hp-border)] px-4 py-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--hp-ink)]">
                <FolderOpen className="h-4 w-4 text-[var(--hp-muted)]" aria-hidden="true" />
                <span>Attached files</span>
                <span className="font-mono text-xs text-[var(--hp-faint)]">
                  {scenario.files.length}
                </span>
              </div>
              <span className="font-mono text-xs text-[var(--hp-faint)]">
                Up to 500 MB
              </span>
            </div>

            <ul className="m-0 list-none divide-y divide-[var(--hp-border)] p-0">
              {scenario.files.map((file) => (
                <li
                  key={file.name}
                  className="flex items-center justify-between gap-4 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileKindIcon kind={file.kind} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--hp-ink)]">
                        {file.name}
                      </p>
                      <p className="font-mono text-xs text-[var(--hp-faint)] tabular-nums">
                        {file.size} · {file.ext}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--hp-faint)]" aria-hidden="true" />
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={onPickFile}
            className="flex w-full min-h-12 cursor-pointer items-center justify-center gap-2 border-t border-dashed border-[var(--hp-border-strong)] px-4 py-3 text-xs font-medium text-[var(--hp-muted)] transition-colors hover:bg-[var(--hp-panel-hover)] hover:text-[var(--hp-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <UploadCloud className="h-4 w-4 text-[var(--hp-accent-ink)]" aria-hidden="true" />
            <span>Drop or choose a real file to start</span>
          </button>
        </div>
      </div>
    </div>
  );
}
