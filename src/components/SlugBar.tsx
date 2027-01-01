"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Pencil, Lock, Unlock, Copy, CheckCheck, QrCode, PanelRightClose, PanelRightOpen, MoreVertical, CircleHelp } from "lucide-react";
import dynamic from "next/dynamic";
import { showToast } from "@/components/ui/Toast";
import { ThemeToggle } from "@/components/ThemeToggle";
import { copyToClipboard } from "@/lib/clipboard";
import { FloatingMenu } from "@/components/ui/FloatingMenu";
import { LiquidFavoriteButton } from "@/components/ui/LiquidFavoriteButton";
import { useRecentSpaces } from "@/hooks/useRecentSpaces";

const QRCodeModal = dynamic(() => import("@/components/QRCodeModal").then((m) => m.QRCodeModal), { ssr: false });
const RenameSlugModal = dynamic(() => import("@/components/RenameSlugModal").then((m) => m.RenameSlugModal), { ssr: false });

function HelpLinks({ onNavigate }: { onNavigate: () => void }) {
  const links = [
    { href: "/guide", label: "User Guide" },
    { href: "/guide#section-10", label: "Keyboard shortcuts" },
    { href: "/privacy", label: "Privacy" },
    { href: "/terms", label: "Terms" },
    { href: "mailto:sandeshpatel.sp.93@gmail.com?subject=Report%20abuse%20-%20FileShare", label: "Report abuse" },
  ];

  return (
    <>
      {links.map(({ href, label }) => (
        <Link
          key={label}
          href={href}
          onClick={onNavigate}
          className="w-full px-4 py-2 rounded-lg hover:bg-[var(--bg-card-hover)] flex items-center text-[var(--text-main)] min-h-11 sm:min-h-9 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          {label}
        </Link>
      ))}
    </>
  );
}

interface SlugBarProps {
  slug:        string;
  isProtected: boolean;
  token:       string | null;
  onLockClick: () => void;
  onToggleFilePanel?: () => void;
  filePanelOpen?: boolean;
}

export function SlugBar({ slug, isProtected, token, onLockClick, onToggleFilePanel, filePanelOpen }: SlugBarProps) {
  const [copied,          setCopied]          = useState(false);
  const [showQR,          setShowQR]          = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showMoreMenu,    setShowMoreMenu]    = useState(false);
  const moreMenuButtonRef = useRef<HTMLButtonElement>(null);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const { recentSpaces, addRecentSpace, togglePin } = useRecentSpaces();

  const isFavorite = recentSpaces.some((item) => item.slug === slug && Boolean(item.pinned));

  const handleToggleFavorite = () => {
    const exists = recentSpaces.some((item) => item.slug === slug);
    if (!exists) addRecentSpace(slug);
    togglePin(slug);
  };

  // Dismiss the mobile More menu on Escape for keyboard users
  useEffect(() => {
    if (!showMoreMenu) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setShowMoreMenu(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showMoreMenu]);

  useEffect(() => {
    const handleOpenQR = () => setShowQR(true);
    window.addEventListener("fileshare:open-qr", handleOpenQR);
    return () => window.removeEventListener("fileshare:open-qr", handleOpenQR);
  }, []);

  async function copyLink() {
    const url = `${window.location.origin}/s/${slug}`;
    const ok = await copyToClipboard(url);
    if (ok) {
      setCopied(true);
      showToast("Workspace link copied to clipboard", "success");
      setTimeout(() => setCopied(false), 2000);
    } else {
      showToast("Failed to copy link", "error");
    }
  }

  return (
    <nav aria-label="Workspace toolbar" className="flex items-center justify-between gap-1 sm:gap-2 w-full min-w-0 max-w-full h-full select-none overflow-visible flex-nowrap">
      {/* Workspace Brand & Interactive Workspace Pill */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink flex-1 overflow-hidden flex-nowrap">
        {/* Brand Logo & Name */}
        <Link
          href="/"
          className="group flex items-center gap-2 shrink-0 cursor-pointer no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded-lg touch-manipulation flex-nowrap min-h-11 min-w-9 sm:min-h-9 sm:min-w-9 justify-center sm:justify-start"
          title="FileShare Home"
        >
          <div className="w-8 h-8 rounded-xl overflow-hidden p-[1.5px] bg-[var(--accent-primary)] shadow-xs transition-opacity group-hover:opacity-90 shrink-0">
            <div className="w-full h-full rounded-[9px] overflow-hidden bg-[var(--bg-surface)] flex items-center justify-center">
              <picture>
                <source srcSet="/logo.webp" type="image/webp" />
                <img
                  src="/logo.png"
                  alt="FileShare Logo"
                  width={32}
                  height={32}
                  decoding="async"
                  fetchPriority="high"
                  className="w-full h-full object-cover"
                />
              </picture>
            </div>
          </div>
          <span className="font-bold text-sm tracking-tight text-[var(--text-main)] hidden sm:inline group-hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap">
            FileShare
          </span>
        </Link>

        {/* Interactive Workspace Slug Pill (Layer 2 Glass) */}
        <button
          type="button"
          onClick={() => setShowRenameModal(true)}
          title={`Edit workspace: ${slug}`}
          aria-label={`Workspace slug: ${slug}. Click to rename or manage.`}
          className="glass-layer-2 group/pill flex items-center gap-1.5 sm:gap-2 min-h-11 sm:min-h-9 h-11 sm:h-9 px-2 sm:px-3.5 rounded-xl hover:bg-[var(--bg-card-hover)] hover:border-[var(--accent-primary)]/50 active:scale-95 transition-colors cursor-pointer min-w-0 shrink max-w-full touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
        >
          <span className="text-xs sm:text-sm font-semibold text-[var(--text-main)] group-hover/pill:text-[var(--accent-primary)] truncate max-w-[3.5rem] min-[360px]:max-w-[5.5rem] min-[400px]:max-w-[8.5rem] sm:max-w-[16rem] font-mono tracking-tight transition-colors min-w-0">
            {slug}
          </span>
          <Pencil size={12} className="text-[var(--text-muted)] group-hover/pill:text-[var(--accent-primary)] transition-colors shrink-0" aria-hidden="true" />
        </button>
      </div>

      {/* Header Actions Toolbar */}
      <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto flex-nowrap" role="toolbar" aria-label="Workspace actions">
        {/* Desktop Liquid Favorite Toggle (available inside More Menu on narrow <640px screens to prevent 320px overflow) */}
        <LiquidFavoriteButton
          active={isFavorite}
          onToggle={handleToggleFavorite}
          size="md"
          ariaLabel={isFavorite ? "Remove workspace from favorites" : "Favorite workspace"}
          title={isFavorite ? "Favorited space" : "Favorite this space"}
          className="glass-layer-2 hidden sm:inline-flex rounded-xl"
        />

        {/* Desktop QR Code Button */}
        <button
          type="button"
          onClick={() => setShowQR(true)}
          className="glass-layer-2 hidden sm:flex h-9 w-9 items-center justify-center shrink-0 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-95 transition-colors cursor-pointer touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          title="Show workspace QR code"
          aria-label="Show workspace QR code"
        >
          <QrCode size={16} aria-hidden="true" />
        </button>

        {/* Copy Link Button */}
        <button
          type="button"
          onClick={copyLink}
          className={`
            min-h-11 min-w-11 h-11 w-11 sm:min-h-9 sm:min-w-0 sm:h-9 sm:w-auto px-0 sm:px-3.5 flex items-center justify-center gap-2 rounded-xl text-xs font-medium active:scale-95 transition-colors border cursor-pointer shrink-0 touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]
            ${copied
              ? "bg-[var(--status-success-bg)] text-[var(--status-success-text)] border-[var(--status-success-border)]"
              : "glass-layer-2 text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]"
            }
          `}
          title={copied ? "Link copied to clipboard" : "Copy workspace link"}
          aria-label={copied ? "Link copied to clipboard" : "Copy workspace link"}
        >
          {copied ? (
            <CheckCheck size={16} className="text-[var(--status-success-text)] shrink-0" aria-hidden="true" />
          ) : (
            <Copy size={16} className="text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">{copied ? "Copied!" : "Copy Link"}</span>
        </button>

        {/* Password Protection Button */}
        <button
          type="button"
          onClick={onLockClick}
          title={isProtected ? "This space is locked. Click to manage its password." : "Add a password. Only people who know it can open this space."}
          aria-label={isProtected ? "Locked. Manage workspace password" : "Lock. Add a workspace password"}
          className={`
            min-h-11 min-w-11 h-11 w-11 sm:min-h-9 sm:min-w-0 sm:h-9 sm:w-auto px-0 sm:px-3.5 flex items-center justify-center gap-2 rounded-xl text-xs font-medium transition-colors border cursor-pointer shrink-0 touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]
            ${isProtected
              ? "bg-[var(--badge-bg)] text-[var(--badge-text)] border-[var(--badge-border)] hover:brightness-105"
              : "glass-layer-2 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]"
            }
          `}
        >
          {isProtected ? (
            <Lock size={16} className="text-[var(--badge-text)] shrink-0" aria-hidden="true" />
          ) : (
            <Unlock size={16} className="shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline whitespace-nowrap">{isProtected ? "Locked" : "Lock"}</span>
        </button>

        {/* Desktop GitHub Link */}
        <a
          href="https://github.com/sandeshPatel06/file-share"
          target="_blank"
          rel="noopener noreferrer"
          className="glass-layer-2 hidden md:flex h-9 w-9 items-center justify-center shrink-0 rounded-xl hover:bg-[var(--bg-card-hover)] transition-colors cursor-pointer touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          title="View GitHub repository"
          aria-label="View GitHub repository"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/github-icon.svg" alt="" width={18} height={18} className="w-4 h-4 object-contain" />
        </a>

        {/* Desktop Theme Toggle */}
        <div className="hidden sm:flex items-center shrink-0">
          <ThemeToggle />
        </div>

        {/* Workspace help and legal links */}
        <button
          ref={helpButtonRef}
          type="button"
          onClick={() => setShowMoreMenu((prev) => !prev)}
          aria-label="Help, keyboard shortcuts, and privacy"
          aria-expanded={showMoreMenu}
          title="Help and privacy"
          className="glass-layer-2 hidden sm:flex h-9 w-9 items-center justify-center shrink-0 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
        >
          <CircleHelp size={16} aria-hidden="true" />
        </button>

        {showMoreMenu && (
          <FloatingMenu
            open={showMoreMenu}
            anchorRef={helpButtonRef}
            placement="bottom-end"
            className="glass-layer-3 hidden sm:flex w-52 max-w-[calc(100vw-1rem)] rounded-xl p-2 flex-col gap-1 text-xs font-medium z-[62]"
          >
            <HelpLinks onNavigate={() => setShowMoreMenu(false)} />
          </FloatingMenu>
        )}

        {/* Mobile More Actions Menu */}
        <div className="relative sm:hidden flex items-center shrink-0">
          <button
            ref={moreMenuButtonRef}
            type="button"
            onClick={() => setShowMoreMenu((prev) => !prev)}
            aria-label="More workspace tools"
            aria-expanded={showMoreMenu}
            title="More workspace tools"
            className="glass-layer-2 min-h-11 min-w-11 h-11 w-11 flex items-center justify-center shrink-0 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-95 transition-colors cursor-pointer touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <MoreVertical size={16} aria-hidden="true" />
          </button>
          {showMoreMenu && (
            <>
              <div
                className="fixed inset-0 z-[61]"
                onClick={() => setShowMoreMenu(false)}
                aria-hidden="true"
              />
              <FloatingMenu
                open={showMoreMenu}
                anchorRef={moreMenuButtonRef}
                placement="bottom-end"
                className="glass-layer-3 w-52 max-w-[calc(100vw-1rem)] rounded-xl p-2 flex flex-col gap-1 text-xs font-medium z-[62]"
              >
                <div
                  onClick={handleToggleFavorite}
                  className="flex items-center justify-between px-4 py-1.5 rounded-lg hover:bg-[var(--bg-card-hover)] min-h-11 transition-colors cursor-pointer"
                >
                  <span className="text-[var(--text-main)]">{isFavorite ? "Favorited Space" : "Favorite Space"}</span>
                  <LiquidFavoriteButton
                    active={isFavorite}
                    onToggle={handleToggleFavorite}
                    size="sm"
                    ariaLabel={isFavorite ? "Remove workspace from favorites" : "Favorite workspace"}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowMoreMenu(false);
                    setShowQR(true);
                  }}
                  aria-label="Show QR code"
                  className="w-full text-left px-4 py-2 rounded-lg hover:bg-[var(--bg-card-hover)] flex items-center gap-2 text-[var(--text-main)] cursor-pointer min-h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <QrCode size={16} className="text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  <span>Show QR Code</span>
                </button>
                <div className="flex items-center justify-between px-4 py-1.5 rounded-lg hover:bg-[var(--bg-card-hover)] min-h-11 transition-colors">
                  <span className="text-[var(--text-main)]">Theme Mode</span>
                  <ThemeToggle />
                </div>
                <a
                  href="https://github.com/sandeshPatel06/file-share"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full text-left px-4 py-2 rounded-lg hover:bg-[var(--bg-card-hover)] flex items-center gap-2 text-[var(--text-main)] cursor-pointer min-h-11 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/github-icon.svg" alt="" width={16} height={16} className="w-4 h-4 object-contain shrink-0" />
                  <span>GitHub Project</span>
                </a>
                <div className="border-t border-[var(--border-color)] my-1" />
                <HelpLinks onNavigate={() => setShowMoreMenu(false)} />
              </FloatingMenu>
            </>
          )}
        </div>

        {/* File Panel Toggle */}
        {onToggleFilePanel && (
          <button
            type="button"
            onClick={onToggleFilePanel}
            aria-pressed={filePanelOpen}
            title={filePanelOpen ? "Close Files" : "Open Files"}
            aria-label={filePanelOpen ? "Close Files" : "Open Files"}
            className={`
              min-h-11 min-w-11 h-11 w-11 sm:min-h-9 sm:min-w-9 sm:h-9 sm:w-9 flex items-center justify-center shrink-0 rounded-xl border transition-colors cursor-pointer touch-manipulation flex-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]
              ${filePanelOpen
                ? "bg-[var(--accent-primary)]/15 text-[var(--accent-primary)] border-[var(--accent-primary)]/40 hover:bg-[var(--accent-primary)]/25"
                : "glass-layer-2 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]"
              }
            `}
          >
            {filePanelOpen ? <PanelRightClose size={16} aria-hidden="true" /> : <PanelRightOpen size={16} aria-hidden="true" />}
          </button>
        )}
      </div>

      <QRCodeModal
        open={showQR}
        onClose={() => setShowQR(false)}
        slug={slug}
      />

      <RenameSlugModal
        key={showRenameModal ? `${slug}-open` : `${slug}-closed`}
        open={showRenameModal}
        onClose={() => setShowRenameModal(false)}
        slug={slug}
        token={token}
      />
    </nav>
  );
}
