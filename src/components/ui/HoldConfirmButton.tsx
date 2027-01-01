"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";

interface HoldConfirmButtonProps {
  onConfirm: () => void;
  label: string;
  holdingLabel?: string;
  holdMs?: number;
  loading?: boolean;
  disabled?: boolean;
  variant?: "danger" | "warning" | "primary";
  className?: string;
}

export function HoldConfirmButton({
  onConfirm,
  label,
  holdingLabel = "Keep holding...",
  holdMs = 850,
  loading = false,
  disabled = false,
  variant = "danger",
  className = "",
}: HoldConfirmButtonProps) {
  const [holdState, setHoldState] = useState<"idle" | "holding" | "cancelled">("idle");
  const fillRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const activeRef = useRef<boolean>(false);
  const completedRef = useRef<boolean>(false);

  const stopRaf = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const resetFill = useCallback(
    (animateBack: boolean) => {
      stopRaf();
      activeRef.current = false;
      const fill = fillRef.current;
      if (fill) {
        fill.style.transition = animateBack
          ? "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)"
          : "none";
        fill.style.transform = "scaleX(0)";
      }
    },
    [stopRaf]
  );

  useEffect(() => {
    return () => stopRaf();
  }, [stopRaf]);

  const startHold = useCallback(() => {
    if (disabled || loading || activeRef.current) return;
    activeRef.current = true;
    completedRef.current = false;
    setHoldState("holding");

    const fill = fillRef.current;
    if (fill) {
      fill.style.transition = "none";
      fill.style.transform = "scaleX(0)";
    }

    startTimeRef.current = performance.now();

    const tick = (now: number) => {
      if (!activeRef.current) return;
      const elapsed = now - startTimeRef.current;
      const progress = Math.min(1, elapsed / holdMs);

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${progress})`;
      }

      if (progress >= 1) {
        activeRef.current = false;
        completedRef.current = true;
        stopRaf();
        setHoldState("idle");
        onConfirm();
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holdMs, loading, onConfirm, stopRaf]);

  const cancelHold = useCallback(() => {
    if (!activeRef.current) return;
    const hadStarted = !completedRef.current;
    resetFill(true);
    setHoldState(hadStarted ? "cancelled" : "idle");
  }, [resetFill]);

  const colorClasses =
    variant === "danger"
      ? "bg-[var(--status-danger-bg)] text-[var(--status-danger-text)] border-[var(--status-danger-border)] hover:brightness-110"
      : variant === "warning"
        ? "bg-[var(--status-warning-bg)] text-[var(--status-warning-text)] border-[var(--status-warning-border)] hover:brightness-110"
        : "bg-[var(--badge-bg)] text-[var(--accent-text)] border-[var(--badge-border)] hover:brightness-110";

  const fillBg =
    variant === "danger"
      ? "bg-[var(--btn-danger-bg)]"
      : variant === "warning"
        ? "bg-[var(--btn-warning-bg)]"
        : "bg-[var(--accent-primary)]";

  return (
    <button
      type="button"
      disabled={disabled || loading}
      onAnimationEnd={() => {
        if (holdState === "cancelled") setHoldState("idle");
      }}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onBlur={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancelHold();
        }
      }}
      aria-label={`${label} (hold to confirm)`}
      className={`relative overflow-hidden inline-flex items-center justify-center gap-2 min-h-11 sm:min-h-10 px-4 py-2 rounded-xl border text-sm font-semibold select-none touch-none cursor-pointer transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] disabled:opacity-50 disabled:cursor-not-allowed ${colorClasses} ${
        holdState === "cancelled" ? "hold-confirm-cancel" : ""
      } ${className}`}
    >
      <span
        ref={fillRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 origin-left ${fillBg} opacity-95`}
        style={{ transform: "scaleX(0)" }}
      />
      <span
        className={`relative z-10 inline-flex items-center gap-2 transition-colors duration-150 ${
          holdState === "holding" || loading ? "text-white drop-shadow-sm" : ""
        }`}
      >
        {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
        <span>
          {loading
            ? "Processing..."
            : holdState === "holding"
              ? holdingLabel
              : holdState === "cancelled"
                ? "Hold longer"
                : label}
        </span>
      </span>
    </button>
  );
}
