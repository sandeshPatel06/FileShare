"use client";

import React, { useState } from "react";

interface SquashToggleProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  id?: string;
  ariaLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function SquashToggle({
  checked,
  onChange,
  id,
  ariaLabel,
  disabled = false,
  className = "",
}: SquashToggleProps) {
  const [squashDir, setSquashDir] = useState<"right" | "left" | null>(null);

  const handleToggle = () => {
    if (disabled) return;
    const next = !checked;
    setSquashDir(next ? "right" : "left");
    onChange(next);
  };

  const animClass =
    squashDir === "right"
      ? "toggle-knob-squash-right"
      : squashDir === "left"
        ? "toggle-knob-squash-left"
        : "";

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={handleToggle}
      className={`group relative inline-flex min-h-11 min-w-12 shrink-0 items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-8 w-12 items-center rounded-full border p-1 transition-colors duration-200 ${
          checked
            ? "bg-[var(--accent-primary)] border-[var(--accent-primary)] shadow-[0_0_16px_-4px_var(--border-glow)]"
            : "bg-[var(--input-bg)] border-[var(--border-strong)] group-hover:border-[var(--accent-primary)]/50"
        }`}
      >
        <span
          onAnimationEnd={() => setSquashDir(null)}
          className={`pointer-events-none block h-6 w-6 rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.28)] transition-transform duration-200 ${
            checked ? "translate-x-4" : "translate-x-0"
          } ${animClass}`}
        />
      </span>
    </button>
  );
}
