"use client";
import React, { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

let lastPointerOrigin: { x: number; y: number } | null = null;
let pointerTrackerAttached = false;

function ensurePointerOriginTracker() {
  if (pointerTrackerAttached || typeof window === "undefined") return;
  pointerTrackerAttached = true;
  window.addEventListener(
    "pointerdown",
    (e) => {
      lastPointerOrigin = { x: e.clientX, y: e.clientY };
    },
    { capture: true, passive: true }
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: string;
  className?: string;
}

const emptySubscribe = () => () => {};

// Global modal stack to handle nested modals, Escape keys, and body scroll lock cleanly
const activeModalStack: string[] = [];

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  maxWidth = "max-w-md",
  className = "",
}: ModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const modalId = useId();

  // Manage modal stack, origin tracking, and body scroll lock
  useEffect(() => {
    ensurePointerOriginTracker();
  }, []);

  useLayoutEffect(() => {
    if (!open || !mounted) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (lastPointerOrigin) {
      const rect = dialog.getBoundingClientRect();
      const ox = Math.max(-96, Math.min(rect.width + 96, lastPointerOrigin.x - rect.left));
      const oy = Math.max(-96, Math.min(rect.height + 96, lastPointerOrigin.y - rect.top));
      dialog.style.transformOrigin = `${Math.round(ox)}px ${Math.round(oy)}px`;
    } else {
      dialog.style.transformOrigin = "center center";
    }
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;

    activeModalStack.push(modalId);
    previousActiveElementRef.current = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";

    const timer = setTimeout(() => {
      const input = dialogRef.current?.querySelector<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (input) {
        input.focus();
      } else {
        dialogRef.current?.focus();
      }
    }, 50);

    return () => {
      clearTimeout(timer);
      const index = activeModalStack.lastIndexOf(modalId);
      if (index !== -1) {
        activeModalStack.splice(index, 1);
      }
      if (activeModalStack.length === 0) {
        document.body.style.overflow = "";
      }
      previousActiveElementRef.current?.focus?.();
    };
  }, [open, modalId]);

  // Keyboard navigation: Escape key (topmost modal only) and focus trap
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Escape key handles only the topmost modal in stack
      if (e.key === "Escape") {
        if (activeModalStack[activeModalStack.length - 1] === modalId) {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
        return;
      }

      // Focus trap within open modal
      if (e.key === "Tab") {
        if (!dialogRef.current) return;
        const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );

        if (focusableElements.length === 0) {
          e.preventDefault();
          return;
        }

        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === firstElement || document.activeElement === dialogRef.current) {
            e.preventDefault();
            lastElement.focus();
          }
        } else {
          if (document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose, modalId]);

  if (!open || !mounted) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-black/80 overflow-y-auto overscroll-contain animate-fade-in"
      onClick={onClose}
    >
      {/* Modal Dialog Box */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "modal-title" : undefined}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
        className={`
          glass-layer-3 relative w-full ${maxWidth} max-w-[calc(100vw-1.5rem)] min-w-0 max-h-[90dvh] text-[var(--text-main)]
          rounded-2xl p-4 sm:p-6
          z-[10000] my-auto flex flex-col animate-origin-menu outline-none overflow-hidden
          ${className}
        `}
      >
        {/* Header */}
        {title ? (
          <header className="flex items-center justify-between mb-4 pb-2 border-b border-[var(--border-color)] shrink-0 select-none">
            <h2 id="modal-title" className="text-xl font-bold text-[var(--text-main)] truncate pr-2 min-w-0 flex-1">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer shrink-0 min-h-12 min-w-12 sm:min-h-10 sm:min-w-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
              aria-label="Close dialog"
            >
              <X size={18} />
            </button>
          </header>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all cursor-pointer z-10 min-h-12 min-w-12 sm:min-h-10 sm:min-w-10 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        )}

        {/* Modal Scrollable Body - single scroll node inside dialog */}
        <section className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-contain">
          {children}
        </section>

        {/* Pinned Footer (Action Controls) */}
        {footer && (
          <footer className="pt-4 mt-4 border-t border-[var(--border-color)] shrink-0">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

export const Dialog = Modal;
