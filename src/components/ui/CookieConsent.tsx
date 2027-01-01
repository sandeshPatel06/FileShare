"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, Settings, Check, X } from "lucide-react";
import { SquashToggle } from "@/components/ui/SquashToggle";

export interface CookiePreferences {
  necessary: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp: number;
}

const STORAGE_KEY = "fileshare_cookie_consent";

const DEFAULT_PREFERENCES: CookiePreferences = {
  necessary: true,
  analytics: false,
  marketing: false,
  timestamp: 0,
};

function applyGtagConsent(prefs: CookiePreferences) {
  if (typeof window !== "undefined" && typeof (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag === "function") {
    (window as unknown as { gtag: (...args: unknown[]) => void }).gtag("consent", "update", {
      analytics_storage: prefs.analytics ? "granted" : "denied",
      ad_storage: prefs.marketing ? "granted" : "denied",
      ad_user_data: prefs.marketing ? "granted" : "denied",
      ad_personalization: prefs.marketing ? "granted" : "denied",
    });
  }
}

function subscribeConsent(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("cookie_preferences_changed", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("cookie_preferences_changed", callback);
  };
}

function getConsentSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getConsentServerSnapshot(): string | null {
  return "";
}

export function CookieConsent() {
  const pathname = usePathname();
  const rawConsent = useSyncExternalStore(subscribeConsent, getConsentSnapshot, getConsentServerSnapshot);
  const [manualOpen, setManualOpen] = useState(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>(DEFAULT_PREFERENCES);

  useEffect(() => {
    if (rawConsent) {
      try {
        const parsed = JSON.parse(rawConsent) as CookiePreferences;
        applyGtagConsent(parsed);
      } catch {
        applyGtagConsent(DEFAULT_PREFERENCES);
      }
    } else if (rawConsent === null) {
      applyGtagConsent(DEFAULT_PREFERENCES);
    }
  }, [rawConsent]);

  useEffect(() => {
    const handleReopen = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setPreferences(JSON.parse(stored));
        }
      } catch {
        // use default
      }
      setIsCustomizeOpen(true);
      setManualOpen(true);
    };
    window.addEventListener("open_cookie_preferences", handleReopen);
    return () => window.removeEventListener("open_cookie_preferences", handleReopen);
  }, []);

  // Close customize modal on Escape key and lock body scroll
  useEffect(() => {
    if (!isCustomizeOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCustomizeOpen(false);
      }
    };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCustomizeOpen]);

  const saveConsent = (prefs: CookiePreferences) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
      window.dispatchEvent(new Event("cookie_preferences_changed"));
    } catch (e) {
      console.warn("Could not save cookie preferences", e);
    }
    setPreferences(prefs);
    applyGtagConsent(prefs);
    setManualOpen(false);
    setIsCustomizeOpen(false);
  };

  const handleAcceptAll = () => {
    saveConsent({
      necessary: true,
      analytics: true,
      marketing: true,
      timestamp: Date.now(),
    });
  };

  const handleRejectNonEssential = () => {
    saveConsent({
      necessary: true,
      analytics: false,
      marketing: false,
      timestamp: Date.now(),
    });
  };

  const handleSaveCustom = () => {
    saveConsent({
      ...preferences,
      timestamp: Date.now(),
    });
  };

  // During SSR / hydrating, do not render modal
  if (rawConsent === "" || (pathname && (/^\/s\/[^/]+/.test(pathname) || /^\/projects\/[^/]+/.test(pathname)))) return null;

  const isOpen = manualOpen || rawConsent === null;
  if (!isOpen) return null;

  return (
    <>
      {!isCustomizeOpen ? (
        /* ── Non-intrusive Bottom Screen Cookie Banner (Layer 3 Glass) ── */
        <aside
          role="region"
          aria-label="Cookie and Privacy Notice"
          className="glass-layer-3 fixed bottom-0 inset-x-0 z-50 border-x-0 border-b-0 px-3 py-2.5 sm:px-6 sm:py-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] animate-fade-in"
        >
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="p-2 rounded-lg bg-[var(--badge-bg)] text-[var(--accent-text)] shrink-0">
                <Cookie className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="text-xs text-[var(--text-muted)] min-w-0 break-words">
                <span className="font-semibold text-[var(--text-main)] mr-1">
                  Cookies &amp; Privacy:
                </span>
                <span>
                  We use essential storage for workspace sync and optional analytics. Read our{" "}
                  <Link href="/cookies" className="text-[var(--accent-text)] underline hover:text-[var(--text-main)] transition-colors">
                    Cookie Policy
                  </Link>.
                </span>
              </div>
            </div>

            <div className="flex flex-row sm:items-center gap-2 shrink-0 w-full md:w-auto sm:justify-end">
              <button
                type="button"
                onClick={() => setIsCustomizeOpen(true)}
                className="glass-layer-2 flex-1 px-2 py-2 sm:flex-none sm:px-4 text-xs font-medium rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] min-h-11 sm:min-h-10 sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
              >
                <span className="sm:hidden">Settings</span>
                <span className="hidden sm:inline">Customize</span>
              </button>
              <button
                type="button"
                onClick={handleRejectNonEssential}
                className="glass-layer-2 flex-1 px-2 py-2 sm:flex-none sm:px-4 text-xs font-medium rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] min-h-11 sm:min-h-10 sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
              >
                <span className="sm:hidden">Reject</span>
                <span className="hidden sm:inline">Reject Optional</span>
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="flex-1 px-2 py-2 sm:flex-none sm:px-4 text-xs font-semibold rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white min-h-11 sm:min-h-10 sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] cursor-pointer"
              >
                <span className="sm:hidden">Accept</span>
                <span className="hidden sm:inline">Accept All</span>
              </button>
            </div>
          </div>
        </aside>
      ) : (
        /* ── Granular Preferences Centered Modal (Layer 3 Glass) ── */
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[var(--backdrop-scrim)] animate-fade-in overflow-hidden"
          onClick={() => setIsCustomizeOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-layer-3 w-full max-w-[min(42rem,calc(100vw-1.5rem))] min-w-0 rounded-2xl p-4 sm:p-5 space-y-3 sm:space-y-4 my-auto max-h-[88dvh] flex flex-col overflow-hidden animate-origin-menu"
          >
            <header className="flex items-center justify-between gap-4 border-b border-[var(--border-color)] pb-3 shrink-0 min-w-0 select-none">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Settings className="w-5 h-5 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <h2 id="cookie-preferences-title" className="font-bold text-xl text-[var(--text-main)] min-w-0">
                  Manage Cookie &amp; Tracking Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomizeOpen(false)}
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--hover-overlay)] transition-colors cursor-pointer min-h-11 min-w-11 sm:min-h-9 sm:min-w-9 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                aria-label="Close customization modal"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="grid grid-cols-1 gap-4 text-xs min-w-0 max-w-full overflow-y-auto overscroll-contain flex-1 pr-1">
              {/* Category 1: Strictly Necessary */}
              <article className="glass-layer-2 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Strictly Necessary</span>
                  <span className="text-xs font-mono px-2 py-1 rounded bg-[var(--badge-bg)] text-[var(--accent-text)]">
                    Always Active
                  </span>
                </div>
                <p className="text-[var(--text-muted)]">
                  Required for core workspace features, keeping protected spaces unlocked during your session, and remembering your theme choice.
                </p>
              </article>

              {/* Category 2: Analytics Cookies */}
              <article className="glass-layer-2 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Performance &amp; Analytics</span>
                  <SquashToggle
                    checked={preferences.analytics}
                    onChange={(next) => setPreferences({ ...preferences, analytics: next })}
                    ariaLabel="Toggle analytics cookies"
                  />
                </div>
                <p className="text-[var(--text-muted)]">
                  Aggregated, anonymized visit counts and traffic sources via Google Analytics 4 with IP anonymization enabled.
                </p>
              </article>

              {/* Category 3: Advertising / Marketing */}
              <article className="glass-layer-2 p-4 rounded-xl space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Advertising &amp; Partner</span>
                  <SquashToggle
                    checked={preferences.marketing}
                    onChange={(next) => setPreferences({ ...preferences, marketing: next })}
                    ariaLabel="Toggle advertising cookies"
                  />
                </div>
                <p className="text-[var(--text-muted)]">
                  Permits Google AdSense cookies on editorial guide and article pages to serve relevant non-intrusive ads.
                </p>
              </article>
            </div>

            <footer className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 shrink-0 min-w-0 border-t border-[var(--border-color)]">
              <span className="text-xs text-[var(--text-muted)]">
                You can change these preferences at any time via the &quot;Cookie Preferences&quot; link in the footer.
              </span>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto self-stretch sm:self-auto">
                <button
                  type="button"
                  onClick={handleRejectNonEssential}
                  className="glass-layer-2 px-4 py-2 text-xs font-medium rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] cursor-pointer min-h-11 sm:min-h-10 w-full sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  Reject Optional
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white inline-flex items-center justify-center gap-2 cursor-pointer min-h-11 sm:min-h-10 w-full sm:w-auto whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)]"
                >
                  <Check className="w-4 h-4" />
                  Save Preferences
                </button>
              </div>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Utility button for page footers to allow users to trigger
 * the cookie consent modal anytime (GDPR & DPDP requirement).
 */
export { CookieSettingsButton } from "./CookieSettingsButton";
