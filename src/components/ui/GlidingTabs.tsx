"use client";

import React, { useLayoutEffect, useRef } from "react";

export interface GlidingTabOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  ariaLabel?: string;
  count?: number;
  className?: string;
}

interface GlidingTabsProps<T extends string = string> {
  options: readonly GlidingTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
  size?: "sm" | "md";
  wrap?: boolean;
}

export function GlidingTabs<T extends string = string>({
  options,
  value,
  onChange,
  ariaLabel,
  className = "",
  size = "sm",
  wrap = false,
}: GlidingTabsProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevRef = useRef<{ left: number; top: number; width: number; initialized: boolean }>({
    left: 0,
    top: 0,
    width: 0,
    initialized: false,
  });

  useLayoutEffect(() => {
    const container = containerRef.current;
    const pill = pillRef.current;
    const activeBtn = buttonRefs.current.get(value);
    if (!container || !pill || !activeBtn) return;

    const updatePill = (animate: boolean) => {
      const containerWidth = container.clientWidth;
      const nextLeft = activeBtn.offsetLeft;
      const nextTop = activeBtn.offsetTop;
      const nextWidth = activeBtn.offsetWidth;
      const nextHeight = activeBtn.offsetHeight;
      const nextRight = Math.max(0, containerWidth - (nextLeft + nextWidth));
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const prev = prevRef.current;
      if (!animate || !prev.initialized || reducedMotion) {
        pill.style.transition = "none";
        pill.style.left = `${nextLeft}px`;
        pill.style.right = `${nextRight}px`;
        pill.style.top = `${nextTop}px`;
        pill.style.height = `${nextHeight}px`;
        pill.style.opacity = "1";
        prevRef.current = { left: nextLeft, top: nextTop, width: nextWidth, initialized: true };
        return;
      }

      const movingRight = nextLeft > prev.left;
      const fastEase = "200ms cubic-bezier(0.22, 1, 0.36, 1)";
      const slowEase = "340ms cubic-bezier(0.32, 0.08, 0.24, 1) 45ms";

      pill.style.transition = movingRight
        ? `right ${fastEase}, left ${slowEase}, top ${fastEase}, height ${fastEase}, opacity 150ms ease`
        : `left ${fastEase}, right ${slowEase}, top ${fastEase}, height ${fastEase}, opacity 150ms ease`;

      pill.style.left = `${nextLeft}px`;
      pill.style.right = `${nextRight}px`;
      pill.style.top = `${nextTop}px`;
      pill.style.height = `${nextHeight}px`;
      pill.style.opacity = "1";

      prevRef.current = { left: nextLeft, top: nextTop, width: nextWidth, initialized: true };
    };

    updatePill(true);

    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => updatePill(false));
    ro.observe(container);
    return () => ro.disconnect();
  }, [value, options]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const visibleOptions = options.filter((opt) => {
      const btn = buttonRefs.current.get(opt.value);
      return btn ? btn.offsetParent !== null : true;
    });
    const idx = visibleOptions.findIndex((o) => o.value === options[currentIndex]?.value);
    if (idx === -1 || visibleOptions.length === 0) return;

    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % visibleOptions.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + visibleOptions.length) % visibleOptions.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = visibleOptions.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const targetOpt = visibleOptions[nextIdx];
      onChange(targetOpt.value);
      buttonRefs.current.get(targetOpt.value)?.focus();
    }
  };

  const btnPadding =
    size === "md" ? "min-h-11 sm:min-h-10 px-4 py-2" : "min-h-11 sm:min-h-8 px-3 py-1";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`glass-layer-1 relative inline-flex max-w-full items-center gap-0.5 rounded-xl p-1 select-none ${
        wrap ? "flex-wrap" : ""
      } ${className}`}
    >
      <span
        ref={pillRef}
        aria-hidden="true"
        className="pointer-events-none absolute rounded-lg bg-[var(--badge-bg)] border border-[var(--badge-border)] shadow-[0_2px_10px_-2px_var(--border-glow),inset_0_1px_0_rgba(255,255,255,0.2)] opacity-0"
      />
      {options.map((opt, index) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) buttonRefs.current.set(opt.value, el);
              else buttonRefs.current.delete(opt.value);
            }}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            aria-label={opt.ariaLabel}
            onClick={() => onChange(opt.value)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${btnPadding} ${
              active
                ? "text-[var(--accent-text)] font-semibold"
                : "text-[var(--text-muted)] hover:text-[var(--text-main)]"
            } ${opt.className || ""}`}
          >
            {opt.label}
            {typeof opt.count === "number" && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-xs leading-none tabular-nums ${
                  active
                    ? "bg-[var(--badge-bg)] text-[var(--accent-text)]"
                    : "bg-[var(--bg-surface)] text-[var(--text-muted)]"
                }`}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
