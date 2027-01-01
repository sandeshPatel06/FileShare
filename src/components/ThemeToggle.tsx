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
    ? "h-10 w-10 rounded-lg glass-layer-1 text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]"
    : "h-12 w-12 min-h-12 min-w-12 sm:h-10 sm:w-10 sm:min-h-10 sm:min-w-10 rounded-xl glass-layer-1 text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]";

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
