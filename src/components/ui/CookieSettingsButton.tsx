"use client";

import { Settings } from "lucide-react";

interface CookieSettingsButtonProps {
  variant?: "link" | "button";
  className?: string;
}

export function CookieSettingsButton({
  variant = "link",
  className = "",
}: CookieSettingsButtonProps) {
  const trigger = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("open_cookie_preferences"));
    }
  };

  if (variant === "button") {
    return (
      <button
        type="button"
        onClick={trigger}
        className={`w-full sm:w-auto px-4 py-2 min-h-11 sm:min-h-10 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${className}`}
      >
        <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Cookie Preferences</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={trigger}
      className={`inline-flex items-center min-h-11 sm:min-h-8 py-1 hover:text-[var(--text-main)] transition-colors underline cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] rounded ${className}`}
    >
      Cookie Preferences
    </button>
  );
}
