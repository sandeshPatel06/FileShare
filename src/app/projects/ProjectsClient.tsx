"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileText,
  Plus,
  ArrowRight,
  Clock,
  X,
  Loader2,
  FolderOpen,
  Sparkles,
  ExternalLink,
  Zap,
} from "lucide-react";
import { LiquidFavoriteButton } from "@/components/ui/LiquidFavoriteButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Footer } from "@/components/Footer";
import { useRecentSpaces } from "@/hooks/useRecentSpaces";
import { generateSlug } from "@/lib/slugGenerator";
import { slugSchema } from "@/lib/validators";

export function ProjectsClient() {
  const router = useRouter();
  const [customSlug, setCustomSlug] = useState("");
  const [customSlugError, setCustomSlugError] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState<string | null>(null);
  const { recentSpaces, removeRecentSpace, togglePin, clearRecentSpaces } = useRecentSpaces();

  const handleCreateSpace = async (prefix?: string) => {
    const key = prefix || "random";
    setLoadingState(key);
    try {
      const url = prefix
        ? `/api/pages/create?new=true&prefix=${encodeURIComponent(prefix)}`
        : "/api/pages/create?new=true";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data.slug) {
          router.push(`/s/${data.slug}`);
          return;
        }
      }
    } catch {
      // Fallback to client-generated slug
    }
    const fallback = generateSlug(prefix);
    router.push(`/s/${fallback}`);
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customSlug.trim();
    if (!trimmed) {
      void handleCreateSpace();
      return;
    }
    const target = trimmed.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const parsed = slugSchema.safeParse(target);
    if (!parsed.success) {
      setCustomSlugError(parsed.error.issues[0]?.message ?? "Enter a valid workspace name.");
      return;
    }
    setCustomSlugError(null);
    setLoadingState(target);
    router.push(`/s/${parsed.data}`);
  };

  const starters = [
    { prefix: "general", title: "General Workspace", icon: FolderOpen, preview: "# Shared space\nNotes and files\nAnyone with the link can edit" },
    { prefix: "notes", title: "Live Notes", icon: FileText, preview: "# Meeting notes\n- Decisions\n- Next steps" },
    { prefix: "code", title: "Code Vault", icon: Sparkles, preview: "# Debug notes\nPaste logs and snippets\nShare a link with your pair" },
    { prefix: "docs", title: "Sandbox Docs", icon: ArrowRight, preview: "# Draft document\nWrite together live\nAttach files up to 500 MB" },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-transparent text-[var(--text-main)] transition-colors duration-200">
      {/* Header */}
      <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2" aria-label="FileShare Home">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-white" aria-hidden="true" />
              </div>
              <span className="font-bold text-sm tracking-tight text-[var(--text-main)]">
                FileShare
              </span>
            </Link>

            <nav aria-label="Projects Navigation" className="hidden sm:flex items-center gap-4 text-xs font-medium text-[var(--text-muted)]">
              <Link href="/" className="py-1 hover:text-[var(--text-main)] transition-colors">Home</Link>
              <Link href="/guide" className="py-1 hover:text-[var(--text-main)] transition-colors">User Guide</Link>
              <Link href="/resources" className="py-1 hover:text-[var(--text-main)] transition-colors">Resources</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button
              onClick={() => handleCreateSpace()}
              disabled={Boolean(loadingState)}
              className="!px-4 !py-1 !rounded-lg text-xs !font-semibold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white min-h-8"
              icon={loadingState === "random" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            >
              {loadingState === "random" ? "Creating..." : "New Space"}
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 space-y-8">
        {/* Page Hero */}
        <div className="space-y-2 text-center sm:text-left">
          <div className="glass-layer-1 inline-flex items-center gap-2 px-4 py-1 rounded-full text-xs font-mono text-[var(--text-muted)]">
            <Sparkles className="w-4 h-4 text-[var(--accent-text)]" />
            <span>Workspace Hub</span>
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[var(--text-main)] text-balance">
            Your Workspaces &amp; Projects
          </h1>
          <p className="text-sm text-[var(--text-muted)] max-w-[65ch] text-pretty">
            Create a new collaborative space or jump back into any of your active rooms. All notes sync in real time and files up to 500MB upload instantly.
          </p>
        </div>

        {/* Action Grid: Create Workspace + Existing Workspaces */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Create Workspace (5 cols) */}
          <section className="glass-layer-2 lg:col-span-5 rounded-2xl p-6 space-y-4">
            <header className="space-y-1">
              <h2 className="text-xl font-bold text-[var(--text-main)] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[var(--accent-text)]" />
                Create a Workspace
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Choose a custom name or generate a random one instantly.
              </p>
            </header>

            {/* Quick Random Button */}
            <Button
              onClick={() => handleCreateSpace()}
              disabled={Boolean(loadingState)}
              className="w-full !py-2 min-h-12 !rounded-xl !font-semibold text-sm bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white flex items-center justify-center gap-2"
              icon={loadingState === "random" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Zap className="w-4 h-4" />}
            >
              {loadingState === "random" ? "Creating workspace..." : "Create Random Workspace"}
            </Button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-[var(--border-color)] w-full"></div>
              <span className="bg-[var(--bg-surface)] px-3 text-xs font-mono text-[var(--text-muted)] uppercase tracking-wider relative rounded">
                or choose a name
              </span>
            </div>

            {/* Custom Slug Form */}
            <form onSubmit={handleCustomSubmit} className="space-y-2">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[var(--text-muted)] select-none">
                  /s/
                </span>
                <input
                  type="text"
                  value={customSlug}
                  onChange={(e) => {
                    setCustomSlug(e.target.value);
                    setCustomSlugError(null);
                  }}
                  placeholder="my-workspace"
                  aria-label="Enter custom workspace name"
                  aria-invalid={Boolean(customSlugError)}
                  aria-describedby={customSlugError ? "custom-workspace-error" : undefined}
                  className="glass-input w-full pl-10 pr-4 py-2 min-h-10 text-sm rounded-lg text-[var(--text-main)] placeholder-[var(--text-muted)] focus:outline-none font-mono"
                />
              </div>
              {customSlugError && (
                <p id="custom-workspace-error" role="alert" className="text-xs text-[var(--status-danger-text)]">
                  {customSlugError}
                </p>
              )}
              <Button
                type="submit"
                disabled={Boolean(loadingState)}
                className="glass-layer-1 w-full !py-2 min-h-10 !rounded-lg text-xs font-semibold hover:bg-[var(--bg-card-hover)] text-[var(--text-main)] hover:border-[var(--accent-primary)] flex items-center justify-center gap-2"
                icon={loadingState && loadingState !== "random" ? <Loader2 className="w-4 h-4 animate-spin" /> : undefined}
                iconRight={!loadingState || loadingState === "random" ? <ArrowRight className="w-4 h-4" /> : undefined}
              >
                Open or Create Space
              </Button>
            </form>

            {/* Starter Templates */}
            <div className="pt-4 border-t border-[var(--border-color)] space-y-2">
              <span className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider block">
                Quick Starters
              </span>
              <div className="grid grid-cols-2 gap-2">
                {starters.map((item) => (
                  <button
                    key={item.prefix}
                    type="button"
                    disabled={Boolean(loadingState)}
                    onClick={() => handleCreateSpace(item.prefix)}
                    className="glass-layer-1 p-3 rounded-xl hover:border-[var(--accent-primary)] text-left transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <item.icon className="w-4 h-4 mb-1 text-[var(--accent-text)]" aria-hidden="true" />
                    <div className="text-xs font-semibold text-[var(--text-main)]">{item.title}</div>
                    <div className="text-xs font-mono text-[var(--text-muted)] truncate">/{item.prefix}-...</div>
                    <p className="mt-1 whitespace-pre-line text-xs text-[var(--text-muted)]">
                      {item.preview}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right Column: Existing / Recent Workspaces (7 cols) */}
          <section className="glass-layer-2 lg:col-span-7 rounded-2xl p-6 space-y-4">
            <header className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] pb-4">
              <div className="space-y-1">
                <h2 className="text-xl font-bold text-[var(--text-main)] flex items-center gap-2">
                  <FolderOpen className="w-4 h-4 text-[var(--accent-text)]" />
                  Your Existing Spaces
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Spaces you have recently visited or pinned on this device.
                </p>
              </div>

              {recentSpaces.length > 0 && (
                <button
                  type="button"
                  onClick={clearRecentSpaces}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--status-danger-text)] transition-colors cursor-pointer"
                >
                  Clear History
                </button>
              )}
            </header>

            {/* Spaces List */}
            <div className="space-y-2">
              {recentSpaces.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 px-4 text-center space-y-4">
                  <div className="glass-layer-1 w-12 h-12 rounded-2xl flex items-center justify-center text-[var(--text-muted)]">
                    <Clock className="w-6 h-6 opacity-40" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[var(--text-main)]">
                      No workspaces visited yet
                    </p>
                    <p className="text-xs text-[var(--text-muted)] max-w-[40ch]">
                      Create a new workspace using the options on the left to start collaborating.
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {["team-notes", "study-group", "phone-transfer"].map((slug) => (
                      <Link
                        key={slug}
                        href={`/s/${slug}`}
                        className="glass-layer-1 rounded-lg px-3 py-1 font-mono text-xs text-[var(--accent-text)] hover:border-[var(--accent-primary)]"
                      >
                        /{slug}
                      </Link>
                    ))}
                  </div>
                </div>
              ) : (
                recentSpaces.map((item) => {
                  const ago = (() => {
                    const diff = Date.now() - item.lastVisited;
                    const mins = Math.floor(diff / 60000);
                    if (mins < 1) return "just now";
                    if (mins < 60) return `${mins}m ago`;
                    const hrs = Math.floor(mins / 60);
                    if (hrs < 24) return `${hrs}h ago`;
                    return `${Math.floor(hrs / 24)}d ago`;
                  })();

                  return (
                    <article
                      key={item.slug}
                      className="glass-layer-1 flex items-center justify-between gap-4 p-4 rounded-xl hover:border-[var(--accent-primary)]/60 transition-colors group"
                    >
                      {/* Left: Favorite + Info */}
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <LiquidFavoriteButton
                          active={Boolean(item.pinned)}
                          onToggle={() => togglePin(item.slug)}
                          ariaLabel={item.pinned ? "Unfavorite workspace" : "Favorite workspace"}
                          title={item.pinned ? "Remove favorite" : "Favorite workspace"}
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Link
                              href={`/s/${item.slug}`}
                              className="font-mono font-semibold text-sm text-[var(--text-main)] hover:text-[var(--accent-text)] transition-colors truncate"
                              title={`Open /s/${item.slug}`}
                            >
                              /s/{item.slug}
                            </Link>
                            {item.pinned && (
                              <span className="text-xs px-2 py-0.5 rounded bg-[var(--accent-primary)]/15 text-[var(--accent-text)] font-medium shrink-0">
                                Pinned
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] mt-1 flex items-center gap-2">
                            <Clock className="w-3 h-3 opacity-60" />
                            <span>Visited {ago}</span>
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          href={`/s/${item.slug}`}
                          className="px-4 py-1 min-h-8 text-xs font-semibold rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white inline-flex items-center gap-2 transition-colors"
                        >
                          Open
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => removeRecentSpace(item.slug)}
                          title="Remove from history"
                          aria-label="Remove from history"
                          className="p-2 rounded-md text-[var(--text-muted)] hover:text-[var(--status-danger-text)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
