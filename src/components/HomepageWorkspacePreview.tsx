"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Copy,
  Eye,
  FileArchive,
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

type PreviewTab = "workspace" | "qr" | "lock";
type EditorTab = "preview" | "write";
type ScenarioId = "meeting" | "transfer" | "checklist";

interface SampleFile {
  name: string;
  size: string;
  kind: "pdf" | "video" | "archive";
  note: string;
}

interface ScenarioPreset {
  id: ScenarioId;
  label: string;
  suggestedPrefix: string;
  content: string;
  files: SampleFile[];
}

const SCENARIOS: ScenarioPreset[] = [
  {
    id: "meeting",
    label: "Meeting notes",
    suggestedPrefix: "meeting",
    content: `# Team sync — Tuesday
- [x] Confirm release checklist
- [x] Upload presentation PDF
- [ ] Share follow-up notes with Priya

> Notes and files stay together on one link.`,
    files: [
      { name: "Launch-Slides.pdf", size: "4.2 MB", kind: "pdf", note: "PDF document" },
      { name: "Workshop-Assets.zip", size: "48.6 MB", kind: "archive", note: "ZIP archive" },
    ],
  },
  {
    id: "transfer",
    label: "Phone to PC",
    suggestedPrefix: "transfer",
    content: `# Files from my phone
Uploaded from mobile browser — ready to download on laptop.

- [x] Holiday clip (340 MB)
- [ ] Export receipts before Friday`,
    files: [
      { name: "Vacation-Clip-4K.mp4", size: "340.2 MB", kind: "video", note: "Video · 500 MB max" },
      { name: "Receipts-2026.pdf", size: "6.4 MB", kind: "pdf", note: "PDF document" },
    ],
  },
  {
    id: "checklist",
    label: "Study group",
    suggestedPrefix: "study",
    content: `# Biology study packet
- [x] Upload chapter 4 summary
- [ ] Add lab dataset before 5 PM
- [ ] Review practice questions together`,
    files: [
      { name: "Chapter-4-Notes.pdf", size: "3.1 MB", kind: "pdf", note: "PDF document" },
      { name: "Lab-Dataset.zip", size: "124.0 MB", kind: "archive", note: "ZIP archive" },
    ],
  },
];

function renderFileIcon(kind: SampleFile["kind"]) {
  if (kind === "video") {
    return <FileVideo className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />;
  }
  if (kind === "archive") {
    return <FileArchive className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />;
  }
  return <FileText className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />;
}

function toggleTaskLine(content: string, targetLineIndex: number): string {
  const lines = content.split("\n");
  const line = lines[targetLineIndex];
  if (typeof line !== "string") return content;

  if (/^\s*-\s+\[\s\]\s*/.test(line)) {
    lines[targetLineIndex] = line.replace(/^(\s*-\s+\[)\s(\]\s*)/, "$1x$2");
  } else if (/^\s*-\s+\[[xX]\]\s*/.test(line)) {
    lines[targetLineIndex] = line.replace(/^(\s*-\s+\[)[xX](\]\s*)/, "$1 $2");
  }
  return lines.join("\n");
}

function LightweightPreview({
  content,
  onToggleLine,
}: {
  content: string;
  onToggleLine: (lineIndex: number) => void;
}) {
  const lines = useMemo(() => content.split("\n"), [content]);

  return (
    <div className="space-y-2 text-xs sm:text-[13px] leading-relaxed text-[var(--text-main)]">
      {lines.map((line, index) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={index} className="h-1" aria-hidden="true" />;
        }

        if (trimmed.startsWith("### ")) {
          return (
            <h4 key={index} className="text-xs font-semibold text-[var(--text-main)] pt-1">
              {trimmed.slice(4)}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3 key={index} className="text-sm font-semibold text-[var(--text-main)] pt-1">
              {trimmed.slice(3)}
            </h3>
          );
        }
        if (trimmed.startsWith("# ")) {
          return (
            <h2 key={index} className="text-base font-bold tracking-tight text-[var(--text-main)] pb-1 border-b border-[var(--border-color)]">
              {trimmed.slice(2)}
            </h2>
          );
        }

        const taskMatch = line.match(/^\s*-\s+\[([ xX])\]\s+(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === "x";
          const label = taskMatch[2];
          return (
            <label
              key={index}
              className="flex items-start gap-2.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] px-2.5 py-2 cursor-pointer hover:border-[var(--accent-primary)] transition-colors"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleLine(index)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--accent-primary)] cursor-pointer"
              />
              <span
                className={
                  checked
                    ? "line-through text-[var(--text-muted)]"
                    : "text-[var(--text-main)] font-medium"
                }
              >
                {label}
              </span>
            </label>
          );
        }

        if (trimmed.startsWith("- ")) {
          return (
            <div key={index} className="flex items-start gap-2 pl-1 text-[var(--text-main)]">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--text-muted)] shrink-0" aria-hidden="true" />
              <span>{trimmed.slice(2)}</span>
            </div>
          );
        }

        if (trimmed.startsWith("> ")) {
          return (
            <blockquote
              key={index}
              className="border-l-2 border-[var(--accent-primary)] bg-[var(--badge-bg)]/50 px-3 py-2 rounded-r-md text-xs text-[var(--text-main)]"
            >
              {trimmed.slice(2)}
            </blockquote>
          );
        }

        return (
          <p key={index} className="text-[var(--text-muted)]">
            {line}
          </p>
        );
      })}
    </div>
  );
}

/** Deterministic vector QR illustration for previewing the toolbar QR flow without external requests. */
function SampleQrGraphic() {
  const cells = [
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 1, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0],
    [0, 1, 0, 1, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0, 1],
    [1, 1, 0, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 0, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 0],
    [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 1, 1, 0],
    [1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1],
  ];

  return (
    <svg
      viewBox="0 0 19 19"
      className="h-28 w-28 text-[#0d1117]"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect width="19" height="19" fill="#ffffff" />
      {cells.flatMap((row, y) =>
        row.map((val, x) =>
          val ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" /> : null
        )
      )}
    </svg>
  );
}

export interface HomepageWorkspacePreviewProps {
  previewSlug: string;
  onLaunchWithContent: (content: string, prefix?: string) => Promise<void> | void;
  onOpenNewSpace: () => void;
  launchingDraft?: boolean;
}

export function HomepageWorkspacePreview({
  previewSlug,
  onLaunchWithContent,
  onOpenNewSpace,
  launchingDraft = false,
}: HomepageWorkspacePreviewProps) {
  const [activeTab, setActiveTab] = useState<PreviewTab>("workspace");
  const [editorTab, setEditorTab] = useState<EditorTab>("preview");
  const [scenarioId, setScenarioId] = useState<ScenarioId>("meeting");
  const [draftContent, setDraftContent] = useState<string>(SCENARIOS[0].content);
  const [hasCustomEdits, setHasCustomEdits] = useState<boolean>(false);
  const [copiedExample, setCopiedExample] = useState<boolean>(false);

  const activeScenario = useMemo(
    () => SCENARIOS.find((item) => item.id === scenarioId) ?? SCENARIOS[0],
    [scenarioId]
  );

  const handleSelectScenario = (next: ScenarioPreset) => {
    setScenarioId(next.id);
    setDraftContent(next.content);
    setHasCustomEdits(false);
    setActiveTab("workspace");
  };

  const handleCopyExample = async () => {
    const url = `${window.location.origin}/s/${previewSlug}`;
    const ok = await copyToClipboard(url);
    if (!ok) {
      showToast("Could not copy link", "error");
      return;
    }
    setCopiedExample(true);
    setTimeout(() => setCopiedExample(false), 1800);
  };

  return (
    <div className="rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] overflow-hidden shadow-sm">
      {/* Faithful replica of workspace SlugBar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--header-bg)] px-3 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--border-color)] bg-[var(--bg-main)]">
            <picture>
              <source srcSet="/logo.webp" type="image/webp" />
              <img
                src="/logo.png"
                alt=""
                width={24}
                height={24}
                className="h-full w-full object-cover"
              />
            </picture>
          </div>
          <div className="flex min-w-0 items-center gap-1.5 rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] px-2 py-1">
            <span className="truncate font-mono text-xs font-medium text-[var(--text-main)] max-w-[145px] sm:max-w-[200px]">
              /s/{previewSlug}
            </span>
          </div>
        </div>

        {/* Workspace feature preview switcher */}
        <div
          role="tablist"
          aria-label="Workspace preview views"
          className="flex items-center gap-1 rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)] p-0.5 text-xs"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "workspace"}
            onClick={() => setActiveTab("workspace")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              activeTab === "workspace"
                ? "bg-[var(--bg-surface)] text-[var(--text-main)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)] border border-transparent"
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Workspace</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "qr"}
            onClick={() => setActiveTab("qr")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              activeTab === "qr"
                ? "bg-[var(--bg-surface)] text-[var(--text-main)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)] border border-transparent"
            }`}
          >
            <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Phone QR</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "lock"}
            onClick={() => setActiveTab("lock")}
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer ${
              activeTab === "lock"
                ? "bg-[var(--bg-surface)] text-[var(--text-main)] border border-[var(--border-color)]"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)] border border-transparent"
            }`}
          >
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Lock</span>
          </button>
        </div>
      </div>

      {/* View 1: Split Notes + Files Workspace (matches SharePage.tsx) */}
      {activeTab === "workspace" && (
        <div className="bg-[var(--bg-main)]">
          {/* Scenario selector + Write/Formatted switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-surface)]/70 px-3 py-2 text-xs">
            <div className="flex items-center gap-1" role="group" aria-label="Sample scenarios">
              {SCENARIOS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectScenario(item)}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    scenarioId === item.id
                      ? "bg-[var(--badge-bg)] text-[var(--accent-text)] border border-[var(--badge-border)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] border border-transparent"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 rounded-md border border-[var(--border-color)] bg-[var(--bg-main)] p-0.5">
              <button
                type="button"
                onClick={() => setEditorTab("preview")}
                aria-pressed={editorTab === "preview"}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  editorTab === "preview"
                    ? "bg-[var(--bg-surface)] text-[var(--text-main)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                <Eye className="h-3 w-3" aria-hidden="true" />
                Formatted
              </button>
              <button
                type="button"
                onClick={() => setEditorTab("write")}
                aria-pressed={editorTab === "write"}
                className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  editorTab === "write"
                    ? "bg-[var(--bg-surface)] text-[var(--text-main)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
                }`}
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Edit text
              </button>
            </div>
          </div>

          {/* Split pane: Notes left (7 cols) + Files right (5 cols) */}
          <div className="grid grid-cols-1 md:grid-cols-12">
            {/* Left: Notes area */}
            <div className="md:col-span-7 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[var(--border-color)] p-4 min-h-[250px]">
              {editorTab === "preview" ? (
                <LightweightPreview
                  content={draftContent}
                  onToggleLine={(lineIdx) => {
                    setDraftContent((prev) => toggleTaskLine(prev, lineIdx));
                    setHasCustomEdits(true);
                  }}
                />
              ) : (
                <textarea
                  value={draftContent}
                  onChange={(e) => {
                    setDraftContent(e.target.value);
                    setHasCustomEdits(true);
                  }}
                  aria-label="Interactive sample note editor"
                  spellCheck={false}
                  className="h-48 w-full resize-none rounded-md border border-[var(--border-color)] bg-[var(--input-bg)] p-3 font-mono text-xs leading-relaxed text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              )}

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-color)] pt-3 text-[11px]">
                <span className="text-[var(--text-muted)]">
                  {hasCustomEdits
                    ? "Edited in preview — ready to save to a real link"
                    : "Click a checkbox or switch to Edit text"}
                </span>
                <button
                  type="button"
                  disabled={launchingDraft}
                  onClick={() => onLaunchWithContent(draftContent, activeScenario.suggestedPrefix)}
                  className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)] hover:underline cursor-pointer disabled:opacity-60"
                >
                  <span>{launchingDraft ? "Opening..." : "Save as live link"}</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right: Files sidebar (matches FilePanel.tsx) */}
            <div className="md:col-span-5 flex flex-col justify-between bg-[var(--bg-surface)]/50 p-4 space-y-3">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-main)]">
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                    <span>Files</span>
                    <span className="rounded border border-[var(--border-color)] bg-[var(--bg-main)] px-1.5 py-0.2 font-mono text-[10px] text-[var(--text-muted)]">
                      {activeScenario.files.length}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">500 MB max</span>
                </div>

                <ul className="space-y-2 list-none p-0 m-0">
                  {activeScenario.files.map((file) => (
                    <li
                      key={file.name}
                      className="flex items-center gap-2.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] p-2.5"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[var(--border-color)] bg-[var(--bg-main)]">
                        {renderFileIcon(file.kind)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-[var(--text-main)]">
                          {file.name}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {file.size} · {file.note}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onOpenNewSpace}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[var(--border-color)] bg-[var(--bg-main)]/60 px-3 py-3 text-center text-[11px] font-medium text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] transition-colors cursor-pointer"
              >
                <UploadCloud className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <span>Open a workspace to upload files</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View 2: Phone QR handoff preview */}
      {activeTab === "qr" && (
        <div className="flex flex-col sm:flex-row items-center gap-6 bg-[var(--bg-main)] p-6 sm:p-8">
          <div className="shrink-0 rounded-xl border border-[var(--border-color)] bg-white p-3 shadow-xs">
            <SampleQrGraphic />
          </div>
          <div className="min-w-0 space-y-3 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-text)]">
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Phone-to-computer handoff</span>
            </div>
            <h3 className="text-base font-bold text-[var(--text-main)]">
              Continue on your phone without installing an app
            </h3>
            <p className="text-xs leading-relaxed text-[var(--text-muted)] max-w-md">
              Inside any workspace, tap the QR icon in the top bar and scan with your camera. Both devices see the same notes and uploaded files.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
              <button
                type="button"
                onClick={handleCopyExample}
                className="inline-flex min-h-[38px] max-w-full items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
              >
                {copiedExample ? (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[var(--status-success-text)]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" aria-hidden="true" />
                )}
                <span className="truncate max-w-[200px]">
                  {copiedExample ? "Link copied" : `Copy /s/${previewSlug}`}
                </span>
              </button>
              <button
                type="button"
                onClick={onOpenNewSpace}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-primary-hover)] transition-colors cursor-pointer"
              >
                <span>Open live workspace</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View 3: Optional password lock preview */}
      {activeTab === "lock" && (
        <div className="flex flex-col items-center justify-center bg-[var(--bg-main)] p-6 sm:p-8 text-center">
          <div className="w-full max-w-sm rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-5 space-y-3 text-left">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--badge-border)] bg-[var(--badge-bg)] text-[var(--accent-text)]">
                <LockKeyhole className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--text-main)]">Optional password lock</p>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">/s/{previewSlug}</p>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--border-color)] bg-[var(--input-bg)] px-3 py-2 font-mono text-xs text-[var(--text-muted)]">
              ••••••••••••
            </div>
            <p className="text-[11px] leading-relaxed text-[var(--text-muted)]">
              Set or remove a password anytime from the workspace toolbar. Visitors need the password to view notes or download files. Transfers use HTTPS, though spaces are not end-to-end encrypted.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
