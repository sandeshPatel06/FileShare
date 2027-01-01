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
    setSplashing(!active);
    onToggle();
  };

  const dims =
    size === "md"
      ? "min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 h-11 w-11 sm:h-9 sm:w-9"
      : "min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 h-11 w-11 sm:h-8 sm:w-8";
  const iconSize = size === "md" ? "w-5 h-5" : "w-4 h-4";

  return (
    <button
      type="button"
      onClick={handleClick}
      onAnimationEnd={() => setSplashing(false)}
      aria-pressed={active}
      aria-label={ariaLabel || (active ? "Remove from favorites" : "Favorite space")}
      title={title || (active ? "Favorited" : "Favorite space")}
      className={`group relative inline-flex shrink-0 items-center justify-center rounded-xl transition-colors duration-150 cursor-pointer hover:bg-[var(--bg-card-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${dims} ${className}`}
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

        <g clipPath={`url(#${clipId})`}>
          <g
            className={`liquid-heart-level ${
              active ? "liquid-heart-level-filled" : "liquid-heart-level-empty"
            } ${splashing ? "liquid-heart-filling" : ""}`}
          >
            <path
              d="M-6 2 Q 0 -1.5 6 2 T 18 2 T 30 2 L 30 28 L -6 28 Z"
              style={{ fill: "var(--favorite-fill)" }}
              className={splashing ? "liquid-wave-slosh" : ""}
            />
            <path
              d="M-6 3 Q 2 0.5 10 3 T 26 3 L 26 28 L -6 28 Z"
              style={{ fill: "var(--favorite-wave)" }}
              className={splashing ? "liquid-wave-slosh-slow" : ""}
            />
          </g>
        </g>

        <path
          d="M12 20.6C12 20.6 3.5 15.2 3.5 9.1C3.5 6.1 5.8 3.9 8.6 3.9C10.4 3.9 11.4 4.8 12 5.9C12.6 4.8 13.6 3.9 15.4 3.9C18.2 3.9 20.5 6.1 20.5 9.1C20.5 15.2 12 20.6 12 20.6Z"
          fill="none"
          stroke={active ? "var(--favorite-stroke)" : "currentColor"}
          strokeWidth={1.85}
          strokeLinejoin="round"
          className={active ? "" : "text-[var(--text-muted)] group-hover:text-[var(--favorite-stroke)] transition-colors"}
        />

        {splashing && (
          <>
            <circle cx="8" cy="2" r="1.25" style={{ fill: "var(--favorite-splash)" }} className="liquid-splash-left" />
            <circle cx="16" cy="2" r="1.1" style={{ fill: "var(--favorite-splash)" }} className="liquid-splash-right" />
            <circle cx="12" cy="1" r="1" style={{ fill: "var(--favorite-splash)" }} className="liquid-splash-center" />
          </>
        )}
      </svg>
    </button>
  );
}
