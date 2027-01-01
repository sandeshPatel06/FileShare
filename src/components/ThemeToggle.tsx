"use client";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Sun, Moon } from "lucide-react";

const emptySubscribe = () => () => {};

interface ThemeToggleProps {
  variant?: "badge" | "surface";
  className?: string;
}

export function ThemeToggle({ variant = "badge", className = "" }: ThemeToggleProps) {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);

  const isSurface = variant === "surface";
  const sizeAndSurfaceClass = isSurface
    ? "min-h-11 min-w-11 sm:min-h-10 sm:min-w-10 rounded-xl glass-layer-1 text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]"
    : "min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 rounded-xl glass-layer-1 text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]";

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className={`shrink-0 ${sizeAndSurfaceClass} ${className}`}
      />
    );
  }

  const isDark = resolvedTheme === "dark" || theme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`group flex items-center justify-center shrink-0 active:scale-95 transition-all duration-200 ease-[var(--ease-spring)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${sizeAndSurfaceClass} ${className}`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
    >
      <span className="transition-transform duration-200 ease-[var(--ease-spring)] group-hover:rotate-12 group-active:scale-90">
        {isDark ? (
          <Sun size={16} className={isSurface ? "text-current" : "text-[var(--accent-indigo)]"} aria-hidden="true" />
        ) : (
          <Moon size={16} className={isSurface ? "text-current" : "text-[var(--accent-indigo)]"} aria-hidden="true" />
        )}
      </span>
    </button>
  );
}
