import {
  Check,
  Copy,
  FileArchive,
  FileText,
  LockKeyhole,
  QrCode,
  Smartphone,
  UploadCloud,
} from "lucide-react";

function WindowBar({ path }: { path: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] bg-[var(--header-bg)] px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <div className="flex shrink-0 gap-1" aria-hidden="true">
          <span className="h-2 w-2 rounded-full bg-[var(--border-color)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--border-color)]" />
          <span className="h-2 w-2 rounded-full bg-[var(--border-color)]" />
        </div>
        <span className="truncate font-mono text-[11px] text-[var(--text-muted)]">
          {path}
        </span>
      </div>
      <span className="shrink-0 rounded border border-[var(--border-color)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
        Example
      </span>
    </div>
  );
}

export function NotesWorkspaceCreative() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]"
    >
      <WindowBar path="/s/meeting-notes" />
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-color)] px-3 py-2">
        <span className="truncate text-xs font-semibold text-[var(--text-main)]">
          Meeting notes
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] px-2 py-1 text-[10px] text-[var(--text-muted)]">
            <Copy size={11} />
            Copy link
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-color)] px-2 py-1 text-[10px] text-[var(--text-muted)]">
            <QrCode size={11} />
            QR
          </span>
          <span className="hidden items-center gap-1 rounded-md border border-[var(--border-color)] px-2 py-1 text-[10px] text-[var(--text-muted)] min-[420px]:inline-flex">
            <LockKeyhole size={11} />
            Lock
          </span>
        </div>
      </div>
      <div className="grid min-h-44 sm:grid-cols-2">
        <div className="space-y-2 border-b border-[var(--border-color)] p-4 font-mono text-[11px] leading-5 sm:border-b-0 sm:border-r">
          <p className="text-[var(--text-muted)]"># Meeting notes</p>
          <p className="text-[var(--text-main)]">## Today</p>
          <p className="text-[var(--text-muted)]">- Review the agenda</p>
          <p className="text-[var(--text-muted)]">- [ ] Share action items</p>
          <p className="text-[var(--text-muted)]">- Add links and files</p>
        </div>
        <div className="hidden space-y-3 p-4 sm:block">
          <div className="h-3 w-2/3 rounded-sm bg-[var(--text-main)]/75" />
          <div className="h-2 w-full rounded-sm bg-[var(--border-color)]" />
          <div className="h-2 w-5/6 rounded-sm bg-[var(--border-color)]" />
          <div className="space-y-2 border-l-2 border-[var(--accent-primary)] pl-3 pt-1">
            <div className="h-2 w-full rounded-sm bg-[var(--border-color)]" />
            <div className="h-2 w-4/5 rounded-sm bg-[var(--border-color)]" />
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
            <Check size={11} className="text-[var(--status-success-text)]" />
            Markdown preview
          </span>
        </div>
      </div>
    </div>
  );
}

export function FilesWorkspaceCreative() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]"
    >
      <WindowBar path="/s/workshop-materials" />
      <div className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] px-3 py-2.5">
        <div className="flex items-center gap-2">
          <FileText size={14} className="text-[var(--accent-text)]" />
          <span className="text-xs font-semibold text-[var(--text-main)]">Files</span>
          <span className="rounded border border-[var(--border-color)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
            2
          </span>
        </div>
        <span className="text-[10px] text-[var(--text-muted)]">500 MB per file</span>
      </div>
      <div className="space-y-2 p-3">
        <div className="flex items-center gap-3 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
          <FileText size={16} className="shrink-0 text-[var(--accent-text)]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[var(--text-main)]">
              workshop-agenda.pdf
            </p>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">2.4 MB</p>
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">PDF</span>
        </div>
        <div className="flex items-center gap-3 rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
          <FileArchive size={16} className="shrink-0 text-[var(--accent-text)]" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-[var(--text-main)]">
              session-files.zip
            </p>
            <p className="mt-1 text-[10px] text-[var(--text-muted)]">48 MB</p>
          </div>
          <span className="text-[10px] text-[var(--text-muted)]">ZIP</span>
        </div>
        <div className="flex items-center justify-center gap-2 rounded-md border border-dashed border-[var(--border-color)] px-3 py-3 text-[11px] text-[var(--text-muted)]">
          <UploadCloud size={14} />
          Drop files here or browse
        </div>
      </div>
    </div>
  );
}

export function DeviceHandoffCreative() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden rounded-lg border border-[var(--border-color)] bg-[var(--bg-main)]"
    >
      <WindowBar path="/s/phone-transfer" />
      <div className="grid gap-3 p-4 sm:grid-cols-[1fr_auto_0.7fr] sm:items-center">
        <div className="rounded-md border border-[var(--border-color)] bg-[var(--bg-surface)] p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[var(--text-muted)]">
              Computer
            </span>
            <span className="inline-flex items-center gap-1 rounded border border-[var(--border-color)] px-1.5 py-1 text-[10px] text-[var(--text-muted)]">
              <QrCode size={11} />
              Show QR
            </span>
          </div>
          <div className="space-y-2 rounded border border-[var(--border-color)] p-3">
            <div className="h-2.5 w-2/3 rounded-sm bg-[var(--text-main)]/70" />
            <div className="h-2 w-full rounded-sm bg-[var(--border-color)]" />
            <div className="h-2 w-4/5 rounded-sm bg-[var(--border-color)]" />
          </div>
          <p className="mt-2 truncate font-mono text-[10px] text-[var(--text-muted)]">
            /s/phone-transfer
          </p>
        </div>
        <span className="hidden h-px w-8 bg-[var(--border-color)] sm:block" />
        <div className="mx-auto w-28 rounded-xl border border-[var(--border-color)] bg-[var(--bg-surface)] p-2 sm:w-full">
          <div className="mx-auto mb-2 h-1 w-7 rounded-full bg-[var(--border-color)]" />
          <div className="rounded-md border border-[var(--border-color)] p-2">
            <div className="mb-2 flex items-center gap-1 text-[10px] font-medium text-[var(--text-main)]">
              <Smartphone size={11} className="text-[var(--accent-text)]" />
              Phone
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-sm bg-[var(--border-color)]" />
              <div className="h-1.5 w-4/5 rounded-sm bg-[var(--border-color)]" />
              <div className="h-1.5 w-2/3 rounded-sm bg-[var(--border-color)]" />
            </div>
          </div>
          <p className="mt-2 text-center text-[9px] text-[var(--text-muted)]">
            Same workspace link
          </p>
        </div>
        <p className="text-[10px] leading-relaxed text-[var(--text-muted)] sm:col-span-3">
          Open the QR code in a workspace toolbar to get its link on another device.
        </p>
      </div>
    </div>
  );
}
