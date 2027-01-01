"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { CheckCircle, AlertCircle, Info, X } from "lucide-react";

export type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  durationMs: number;
}

let globalShowToast: ((msg: string, type?: ToastType) => void) | null = null;

export function showToast(message: string, type: ToastType = "info") {
  globalShowToast?.(message, type);
}

const icons: Record<ToastType, React.ReactNode> = {
  success: <CheckCircle size={17} className="text-[var(--status-success-text)] shrink-0" />,
  error: <AlertCircle size={17} className="text-[var(--status-danger-text)] shrink-0" />,
  info: <Info size={17} className="text-[var(--accent-indigo)] shrink-0" />,
};

const toastStyles: Record<ToastType, string> = {
  success: "glass-layer-3 border-[var(--status-success-border)] text-[var(--text-main)]",
  error: "glass-layer-3 border-[var(--status-danger-border)] text-[var(--text-main)]",
  info: "glass-layer-3 text-[var(--text-main)]",
};

const MAX_VISIBLE_TOASTS = 3;

export function ToastProvider() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((x) => x.id !== id));
  }, []);

  const scheduleDismiss = useCallback(
    (id: string, ms: number) => {
      const existing = timersRef.current.get(id);
      if (existing) clearTimeout(existing);
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((x) => x.id !== id));
      }, ms);
      timersRef.current.set(id, timer);
    },
    []
  );

  const pauseTimer = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
  }, []);

  const addToast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
      const durationMs = type === "error" ? 5000 : 3200;

      setToasts((prev) => {
        const trimmed = prev.length >= MAX_VISIBLE_TOASTS ? prev.slice(prev.length - MAX_VISIBLE_TOASTS + 1) : prev;
        return [...trimmed, { id, message, type, durationMs }];
      });

      scheduleDismiss(id, durationMs);
    },
    [scheduleDismiss]
  );

  useEffect(() => {
    globalShowToast = addToast;
    const timers = timersRef.current;
    return () => {
      globalShowToast = null;
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, [addToast]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 bottom-4 sm:inset-x-auto sm:bottom-6 sm:right-6 z-[10000] flex flex-col items-stretch sm:items-end gap-2 pointer-events-none pb-[env(safe-area-inset-bottom)] max-h-[50dvh] overflow-hidden min-w-0 sm:max-w-[22rem]"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          onMouseEnter={() => pauseTimer(toast.id)}
          onMouseLeave={() => scheduleDismiss(toast.id, 1800)}
          onFocus={() => pauseTimer(toast.id)}
          onBlur={() => scheduleDismiss(toast.id, 1800)}
          className={`
            pointer-events-auto flex items-center gap-2
            border rounded-xl px-4 py-2 opacity-100
            text-xs font-bold w-full sm:w-auto sm:min-w-[15rem] sm:max-w-[22rem]
            animate-slide-up transition-transform duration-150 ${toastStyles[toast.type]}
          `}
        >
          {icons[toast.type]}
          <span className="flex-1 min-w-0 break-words">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors p-2 min-h-11 min-w-11 sm:min-h-8 sm:min-w-8 flex items-center justify-center -mr-1 cursor-pointer shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
            title="Dismiss"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
