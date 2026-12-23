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
    ? "h-10 w-10 sm:h-9 sm:w-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-color)] text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]"
    : "h-11 w-11 min-h-[44px] min-w-[44px] sm:h-10 sm:w-10 sm:min-h-[40px] sm:min-w-[40px] rounded-xl bg-[var(--badge-bg)] border border-[var(--border-color)] text-[var(--text-main)] hover:bg-[var(--border-color)] shadow-sm";

  if (!mounted) {
    return (
      <div
        className={`shrink-0 ${sizeAndSurfaceClass} ${className}`}
      />
    );
  }

  const isDark = resolvedTheme === "dark" || theme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={`flex items-center justify-center shrink-0 active:scale-95 transition-all duration-200 cursor-pointer ${sizeAndSurfaceClass} ${className}`}
      title={`Switch to ${isDark ? "light" : "dark"} mode`}
      aria-label="Toggle theme"
    >
      {isDark ? (
        <Sun size={16} className={isSurface ? "text-current" : "text-[var(--accent-indigo)]"} />
      ) : (
        <Moon size={16} className={isSurface ? "text-current" : "text-[var(--accent-indigo)]"} />
      )}
    </button>
  );
}
