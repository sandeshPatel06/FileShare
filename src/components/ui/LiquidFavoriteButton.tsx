"use client";

import React, { useId, useState } from "react";

interface LiquidFavoriteButtonProps {
  active: boolean;
  onToggle: () => void;
  ariaLabel?: string;
  title?: string;
  size?: "sm" | "md";
  className?: string;
}

export function LiquidFavoriteButton({
  active,
  onToggle,
  ariaLabel,
  title,
  size = "sm",
  className = "",
}: LiquidFavoriteButtonProps) {
  const clipId = useId();
  const [splashing, setSplashing] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (!active) {
      setSplashing(true);
    } else {
      setSplashing(false);
    }
    onToggle();
  };

  const dims = size === "md" ? "min-h-12 min-w-12 sm:min-h-10 sm:min-w-10" : "min-h-10 min-w-10 sm:min-h-8 sm:min-w-8";
  const iconSize = size === "md" ? "w-5 h-5" : "w-4 h-4";

  return (
    <button
      type="button"
      onClick={handleClick}
      onAnimationEnd={() => setSplashing(false)}
      aria-pressed={active}
      aria-label={ariaLabel || (active ? "Remove from favorites" : "Favorite space")}
      title={title || (active ? "Favorited" : "Favorite space")}
      className={`group relative inline-flex items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/60 ${dims} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        className={`${iconSize} overflow-visible ${splashing ? "liquid-heart-pop" : ""}`}
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.6C12 20.6 3.5 15.2 3.5 9.1C3.5 6.1 5.8 3.9 8.6 3.9C10.4 3.9 11.4 4.8 12 5.9C12.6 4.8 13.6 3.9 15.4 3.9C18.2 3.9 20.5 6.1 20.5 9.1C20.5 15.2 12 20.6 12 20.6Z" />
          </clipPath>
        </defs>

        {/* Liquid inside clipped heart */}
        <g clipPath={`url(#${clipId})`}>
          <g
            className={`liquid-heart-level ${
              active ? "liquid-heart-level-filled" : "liquid-heart-level-empty"
            } ${splashing ? "liquid-heart-filling" : ""}`}
          >
            <path
              d="M-6 2 Q 0 -1.5 6 2 T 18 2 T 30 2 L 30 28 L -6 28 Z"
              className={`fill-rose-500 ${splashing ? "liquid-wave-slosh" : ""}`}
            />
            <path
              d="M-6 3 Q 2 0.5 10 3 T 26 3 L 26 28 L -6 28 Z"
              className={`fill-rose-400/65 ${splashing ? "liquid-wave-slosh-slow" : ""}`}
            />
          </g>
        </g>

        {/* Crisp heart rim */}
        <path
          d="M12 20.6C12 20.6 3.5 15.2 3.5 9.1C3.5 6.1 5.8 3.9 8.6 3.9C10.4 3.9 11.4 4.8 12 5.9C12.6 4.8 13.6 3.9 15.4 3.9C18.2 3.9 20.5 6.1 20.5 9.1C20.5 15.2 12 20.6 12 20.6Z"
          fill="none"
          stroke={active ? "#f43f5e" : "currentColor"}
          strokeWidth={1.85}
          strokeLinejoin="round"
          className={active ? "" : "text-[var(--text-muted)] group-hover:text-rose-400 transition-colors"}
        />

        {/* Brim splash droplets on like */}
        {splashing && (
          <>
            <circle cx="8" cy="2" r="1.25" className="fill-rose-400 liquid-splash-left" />
            <circle cx="16" cy="2" r="1.1" className="fill-rose-400 liquid-splash-right" />
            <circle cx="12" cy="1" r="1" className="fill-rose-300 liquid-splash-center" />
          </>
        )}
      </svg>
    </button>
  );
}
