"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

const NAV_LINKS = [
  { href: "/projects", label: "Workspaces" },
  { href: "/guide", label: "Guide" },
  { href: "/resources", label: "Resources" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
] as const;

interface SiteHeaderProps {
  maxWidthClass?: string;
  rightSlot?: React.ReactNode;
}

export function SiteHeader({
  maxWidthClass = "max-w-5xl",
  rightSlot,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
      <div
        className={`${maxWidthClass} mx-auto flex h-16 items-center justify-between gap-2 px-4 sm:px-6`}
      >
        <div className="flex min-w-0 items-center gap-6">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2 rounded-lg text-sm font-bold tracking-tight text-[var(--text-main)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg">
              <picture className="h-full w-full">
                <source srcSet="/logo.webp" type="image/webp" />
                <img
                  src="/logo.png"
                  alt=""
                  width={32}
                  height={32}
                  className="h-full w-full scale-[1.35] object-cover"
                />
              </picture>
            </span>
            <span>FileShare</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-4 text-xs font-medium text-[var(--text-muted)] md:flex"
          >
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-9 items-center rounded-lg px-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                    active
                      ? "bg-[var(--badge-bg)] font-semibold text-[var(--accent-text)]"
                      : "hover:text-[var(--text-main)]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle variant="surface" className="min-h-11 min-w-11 sm:min-h-10 sm:min-w-10" />
          {rightSlot}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="glass-layer-2 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl text-[var(--text-main)] transition-colors hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="glass-layer-3 border-t border-[var(--border-color)] px-4 py-3 md:hidden animate-slide-down"
        >
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {NAV_LINKS.map((item) => {
              const active =
                pathname === item.href || pathname?.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                      active
                        ? "bg-[var(--badge-bg)] font-semibold text-[var(--accent-text)]"
                        : "text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
