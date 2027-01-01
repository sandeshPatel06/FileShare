"use client";
import React, { useRef } from "react";
import { Loader2 } from "lucide-react";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "glow" | "ghost" | "danger" | "success" | "outline" | "custom";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  magnetic?: boolean;
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  type = "button",
  loading = false,
  icon,
  iconRight,
  magnetic,
  disabled,
  className = "",
  onPointerMove,
  onPointerLeave,
  ...props
}: ButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLSpanElement>(null);

  const isMagnetic = magnetic ?? (variant === "glow" || size === "lg" || size === "xl");

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    if (!isMagnetic || disabled || loading || e.pointerType !== "mouse") return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const btn = buttonRef.current;
    const inner = contentRef.current;
    if (!btn || !inner) return;

    const rect = btn.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));

    btn.style.transition = "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)";
    btn.style.transform = `translate3d(${(nx * 5).toFixed(2)}px, ${(ny * 3.5).toFixed(2)}px, 0) scale(1.015)`;

    inner.style.transition = "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)";
    inner.style.transform = `translate3d(${(nx * 4.5).toFixed(2)}px, ${(ny * 3).toFixed(2)}px, 0)`;
  };

  const resetMagnet = () => {
    const btn = buttonRef.current;
    const inner = contentRef.current;
    if (btn) {
      btn.style.transition = "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)";
      btn.style.transform = "";
    }
    if (inner) {
      inner.style.transition = "transform 300ms cubic-bezier(0.22, 1, 0.36, 1)";
      inner.style.transform = "";
    }
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerLeave?.(e);
    if (isMagnetic) resetMagnet();
  };

  const baseStyles =
    "inline-flex items-center justify-center font-bold rounded-xl transition-all duration-200 outline-none select-none disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none hover:scale-[1.015] active:scale-[0.97] disabled:hover:scale-100 disabled:active:scale-100 cursor-pointer focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-main)]";

  const sizes = {
    xs: "px-2.5 py-1 min-h-11 sm:min-h-8 text-xs gap-2 rounded-lg font-semibold",
    sm: "px-4 py-1.5 min-h-11 sm:min-h-9 text-sm gap-2 rounded-lg font-bold",
    md: "px-4 py-2 min-h-11 sm:min-h-10 text-sm gap-2 rounded-xl font-bold",
    lg: "px-6 py-2.5 min-h-12 text-sm gap-2 rounded-xl font-bold",
    xl: "px-8 py-4 min-h-12 text-sm gap-2 rounded-2xl font-bold",
  };

  const variants = {
    primary:
      "bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-white shadow-sm border border-[var(--btn-primary-border)] focus-visible:ring-[var(--focus-ring)]",
    glow:
      "bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-white shadow-md shadow-[0_0_16px_var(--border-glow)] border border-[var(--btn-primary-border)] focus-visible:ring-[var(--focus-ring)]",
    secondary:
      "glass-layer-2 text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:bg-[var(--border-color)] focus-visible:ring-[var(--focus-ring)]",
    ghost:
      "bg-transparent text-[var(--text-main)] hover:bg-[var(--hover-overlay)] border border-transparent hover:border-[var(--border-color)] focus-visible:ring-[var(--focus-ring)]",
    outline:
      "bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] focus-visible:ring-[var(--focus-ring)]",
    danger:
      "bg-[var(--btn-danger-bg)] hover:bg-[var(--btn-danger-hover)] active:bg-[var(--btn-danger-active)] text-white border border-[var(--btn-danger-border)] shadow-sm focus-visible:ring-[var(--status-danger-text)]",
    success:
      "bg-[var(--btn-success-bg)] hover:bg-[var(--btn-success-hover)] active:bg-[var(--btn-success-active)] text-white border border-[var(--btn-success-border)] shadow-sm focus-visible:ring-[var(--accent-primary)]",
    custom: "",
  };

  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerCancel={resetMagnet}
      className={`${baseStyles} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      <span ref={contentRef} className="inline-flex items-center justify-center gap-[inherit] pointer-events-none">
        {loading ? (
          <Loader2
            size={16}
            className="animate-spin text-current shrink-0"
            aria-hidden="true"
          />
        ) : (
          icon && <span className="shrink-0 flex items-center justify-center">{icon}</span>
        )}
        {children}
        {!loading && iconRight && <span className="shrink-0 flex items-center justify-center">{iconRight}</span>}
      </span>
    </button>
  );
}
