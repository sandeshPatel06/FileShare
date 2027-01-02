"use client";
import { useState, useEffect, useSyncExternalStore, useRef } from "react";
import dynamic from "next/dynamic";
import { SlugBar } from "@/components/SlugBar";
import { TextEditor } from "@/components/TextEditor";

const FilePanel = dynamic(() => import("@/components/FilePanel").then((m) => m.FilePanel), {
  loading: () => (
    <div className="flex flex-col gap-3 p-4" aria-label="Files panel loading">
      <div className="h-5 w-24 rounded skeleton" />
      <div className="h-32 rounded-lg border border-dashed border-[var(--border-color)] skeleton" />
      <div className="h-10 rounded skeleton" />
    </div>
  ),
  ssr: false,
});
const PasswordGate = dynamic(() => import("@/components/PasswordGate").then((m) => m.PasswordGate), { ssr: false });
const PasswordModal = dynamic(() => import("@/components/PasswordModal").then((m) => m.PasswordModal), { ssr: false });
import { PanelRightClose, FolderOpen, UploadCloud, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useRecentSpaces } from "@/hooks/useRecentSpaces";

interface SharePageProps {
  pageData: {
    slug:        string;
    isProtected: boolean;
    content:     string;
  };
}

const emptySubscribe = () => () => {};
const WORKSPACE_HINT_KEY = "fileshare-workspace-hint-dismissed";

function subscribeWorkspaceHint(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("fileshare:workspace-hint", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("fileshare:workspace-hint", callback);
  };
}

function getWorkspaceHintSnapshot() {
  try {
    return localStorage.getItem(WORKSPACE_HINT_KEY) !== "true";
  } catch {
    return true;
  }
}

function getWorkspaceHintServerSnapshot() {
  return false;
}

const subscribeDesktop = (callback: () => void) => {
  if (typeof window === "undefined") return () => {};
  const media = window.matchMedia("(min-width: 640px)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
};

const getIsDesktop = () => (typeof window !== "undefined" ? window.innerWidth >= 640 : true);
const getServerIsDesktop = () => true;

export function SharePage({ pageData }: SharePageProps) {
  const { slug, isProtected: initialProtected } = pageData;

  const storedToken = useSyncExternalStore(
    emptySubscribe,
    () => {
      if (typeof window === "undefined") return null;
      return localStorage.getItem(`token:${slug}`) || sessionStorage.getItem(`token:${slug}`);
    },
    () => null
  );

  const isDesktop = useSyncExternalStore(subscribeDesktop, getIsDesktop, getServerIsDesktop);
  const [userPanelToggle, setUserPanelToggle] = useState<boolean | null>(null);
  const showFilePanel = userPanelToggle ?? isDesktop;

  const [tokenState, setTokenState]           = useState<string | null>(null);
  const [isProtected, setIsProtected]         = useState(initialProtected);
  const [isUnlockedState, setIsUnlockedState] = useState(false);
  const [showPwModal, setShowPwModal]         = useState(false);
  const showWorkspaceHint = useSyncExternalStore(
    subscribeWorkspaceHint,
    getWorkspaceHintSnapshot,
    getWorkspaceHintServerSnapshot
  );
  const { addRecentSpace }                    = useRecentSpaces();
  const [globalDragging, setGlobalDragging]   = useState(false);
  const dragCounter                           = useRef(0);

  const handleGlobalDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current += 1;
    if (e.dataTransfer.types && Array.from(e.dataTransfer.types).includes("Files")) {
      setGlobalDragging(true);
    }
  };

  const handleGlobalDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleGlobalDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current -= 1;
    if (dragCounter.current <= 0) {
      dragCounter.current = 0;
      setGlobalDragging(false);
    }
  };

  const handleGlobalDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    setGlobalDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setUserPanelToggle(true);
      window.dispatchEvent(
        new CustomEvent("fileshare:drop-upload", { detail: e.dataTransfer.files })
      );
    }
  };

  useEffect(() => {
    if (slug) {
      addRecentSpace(slug);
    }
  }, [slug, addRecentSpace]);

  function dismissWorkspaceHint() {
    try {
      localStorage.setItem(WORKSPACE_HINT_KEY, "true");
    } catch {
      // The hint remains dismissed for this mounted workspace.
    }
    window.dispatchEvent(new Event("fileshare:workspace-hint"));
  }

  // Close the mobile file panel on Escape.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (showFilePanel && typeof window !== "undefined" && window.innerWidth < 640) {
        setUserPanelToggle(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showFilePanel]);

  // Lock document-level scrolling & overscroll bounce while the workspace shell is mounted.
  // This guarantees document.documentElement.scrollHeight === window.innerHeight under all
  // screen dimensions and mobile dynamic browser chrome resize events.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const originalHtmlOverflow = html.style.overflow;
    const originalBodyOverflow = body.style.overflow;
    const originalHtmlOverscroll = html.style.overscrollBehavior;
    const originalBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    html.style.overscrollBehavior = "none";
    body.style.overscrollBehavior = "none";

    return () => {
      html.style.overflow = originalHtmlOverflow;
      body.style.overflow = originalBodyOverflow;
      html.style.overscrollBehavior = originalHtmlOverscroll;
      body.style.overscrollBehavior = originalBodyOverscroll;
    };
  }, []);

  const effectiveToken = tokenState ?? storedToken;
  const isUnlocked = !isProtected || Boolean(effectiveToken) || isUnlockedState;

  function handleUnlocked(newToken: string, rememberDevice?: boolean) {
    setTokenState(newToken);
    setIsUnlockedState(true);
    if (typeof window !== "undefined") {
      sessionStorage.setItem(`token:${slug}`, newToken);
      if (rememberDevice) {
        localStorage.setItem(`token:${slug}`, newToken);
      }
    }
  }

  function handleLockClick() {
    if (!isUnlocked) return;
    setShowPwModal(true);
  }

  if (isProtected && !isUnlocked) {
    return <PasswordGate slug={slug} onUnlocked={handleUnlocked} />;
  }

  return (
    <div
      id="workspace-shell"
      onDragEnter={handleGlobalDragEnter}
      onDragOver={handleGlobalDragOver}
      onDragLeave={handleGlobalDragLeave}
      onDrop={handleGlobalDrop}
      className="flex flex-col h-screen h-dvh max-h-dvh flex-1 min-h-0 w-full max-w-full overflow-hidden overscroll-none bg-transparent text-[var(--text-main)] transition-colors duration-200 relative"
    >
      {/* Global Drag & Drop Overlay */}
      {globalDragging && (
        <div
          className="glass-layer-3 absolute inset-0 z-50 border-2 border-dashed border-[var(--accent-primary)] rounded-lg flex flex-col items-center justify-center gap-4 p-6 pointer-events-none transition-all"
          aria-hidden="true"
        >
          <div className="w-16 h-16 rounded-2xl bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/30 flex items-center justify-center text-[var(--accent-text)] animate-scale-in">
            <UploadCloud size={32} />
          </div>
          <div className="text-center">
            <h3 className="text-xl font-bold text-[var(--text-main)]">
              Drop files anywhere to upload
            </h3>
            <p className="text-sm text-[var(--text-muted)] mt-2">
              Supports any file format up to 500 MB per file
            </p>
          </div>
        </div>
      )}
      {/* Top Header Navigation (Layer 1 Glass) */}
      <header className="glass-layer-1 h-14 min-h-14 max-h-14 px-2 sm:px-4 border-x-0 border-t-0 flex items-center shrink-0 w-full min-w-0 max-w-full z-[60] transition-colors duration-200 overflow-hidden">
        <SlugBar
          slug={slug}
          isProtected={isProtected}
          token={effectiveToken}
          onLockClick={handleLockClick}
          onToggleFilePanel={() => setUserPanelToggle(!showFilePanel)}
          filePanelOpen={showFilePanel}
        />
      </header>

      {showWorkspaceHint && !isProtected && (
        <aside className="glass-layer-1 flex items-center justify-between gap-4 border-x-0 border-t-0 px-4 py-1.5 text-xs text-[var(--text-muted)]">
          <p>Anyone with this link can edit. Share it, or lock this space with a password.</p>
          <button
            type="button"
            onClick={dismissWorkspaceHint}
            aria-label="Dismiss workspace sharing hint"
            className="inline-flex min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </aside>
      )}

      {/* Main Workspace */}
      <main className="flex-1 min-h-0 flex flex-row min-w-0 w-full max-w-full relative overflow-hidden">
        {/* Left Editor Pane */}
        <section aria-label="Markdown workspace" className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
          <TextEditor slug={slug} initialContent={pageData.content} token={effectiveToken} />
        </section>

        {/* Right Files sidebar: Layer 1 Glass */}
        <aside
          aria-label="Files"
          inert={!showFilePanel}
          className={`
            glass-layer-1 absolute sm:static inset-y-0 right-0 z-40 sm:z-auto border-y-0 border-r-0
            flex flex-col shrink-0 min-h-0 overflow-hidden overscroll-contain max-w-full
            transition-[transform,width,opacity] duration-200 ease-in-out
            w-[min(20rem,88vw)] sm:max-w-full
            ${showFilePanel
              ? "translate-x-0 opacity-100 sm:w-[19rem] md:w-[20rem] lg:w-[22rem] shadow-xl sm:shadow-none"
              : "translate-x-full opacity-0 sm:opacity-0 sm:translate-x-0 sm:w-0 sm:border-l-0 sm:overflow-hidden pointer-events-none sm:pointer-events-auto"
            }
          `}
        >
          {/* Mobile close handle */}
          <div className="flex items-center justify-between px-4 py-2 border-b border-[var(--border-color)] sm:hidden shrink-0">
            <div className="flex items-center gap-2 text-[var(--text-main)] font-semibold">
              <FolderOpen size={16} className="text-[var(--accent-primary)]" />
              <span className="text-xs uppercase tracking-wider font-mono">Files</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setUserPanelToggle(false)}
              className="min-h-11 min-w-11 p-2 rounded-xl hover:bg-[var(--hover-overlay)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              aria-label="Close Files"
              icon={<PanelRightClose size={16} />}
            />
          </div>
          <FilePanel slug={slug} token={effectiveToken} />
        </aside>

        {/* Mobile overlay backdrop */}
        {showFilePanel && (
          <div
            aria-hidden="true"
            className="sm:hidden absolute inset-0 bg-[var(--backdrop-scrim)] z-30 transition-opacity duration-200 touch-none overscroll-none cursor-pointer"
            onClick={() => setUserPanelToggle(false)}
          />
        )}
      </main>

      <PasswordModal
        slug={slug}
        isProtected={isProtected}
        token={effectiveToken}
        open={showPwModal}
        onClose={() => setShowPwModal(false)}
        onSuccess={(protectedState, newToken) => {
          setIsProtected(protectedState);
          if (protectedState && newToken) {
            setTokenState(newToken);
            if (typeof window !== "undefined") {
              sessionStorage.setItem(`token:${slug}`, newToken);
              if (localStorage.getItem(`token:${slug}`) !== null) {
                localStorage.setItem(`token:${slug}`, newToken);
              }
            }
          } else if (!protectedState) {
            setTokenState(null);
            if (typeof window !== "undefined") {
              sessionStorage.removeItem(`token:${slug}`);
              localStorage.removeItem(`token:${slug}`);
            }
          }
        }}
      />

    </div>
  );
}
