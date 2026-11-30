"use client";

import { useState, useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cookie, Settings, Check, X } from "lucide-react";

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
        /* ── Non-intrusive Bottom Screen Cookie Banner ── */
        <aside
          role="region"
          aria-label="Cookie and Privacy Notice"
          className="fixed bottom-0 inset-x-0 z-50 px-3 py-2 sm:px-6 sm:py-3.5 bg-[var(--header-bg)] border-t border-[var(--border-color)] shadow-xl animate-fade-in"
        >
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
              <div className="p-1.5 sm:p-2 rounded-lg bg-[var(--badge-bg)] text-[var(--accent-text)] shrink-0">
                <Cookie className="w-4 h-4 sm:w-4.5 sm:h-4.5" aria-hidden="true" />
              </div>
              <div className="text-xs sm:text-[13px] text-[var(--text-muted)] leading-relaxed min-w-0 break-words">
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

            <div className="flex flex-row sm:items-center gap-1.5 sm:gap-2 shrink-0 w-full md:w-auto sm:justify-end">
              <button
                type="button"
                onClick={() => setIsCustomizeOpen(true)}
                className="flex-1 px-2 py-2 sm:flex-none sm:px-3.5 text-[11px] sm:text-xs font-medium rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] min-h-[44px] sm:min-h-[36px] sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
              >
                <span className="sm:hidden">Settings</span>
                <span className="hidden sm:inline">Customize</span>
              </button>
              <button
                type="button"
                onClick={handleRejectNonEssential}
                className="flex-1 px-2 py-2 sm:flex-none sm:px-3.5 text-[11px] sm:text-xs font-medium rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] min-h-[44px] sm:min-h-[36px] sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
              >
                <span className="sm:hidden">Reject</span>
                <span className="hidden sm:inline">Reject Optional</span>
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="flex-1 px-2 py-2 sm:flex-none sm:px-4.5 text-[11px] sm:text-xs font-semibold rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white min-h-[44px] sm:min-h-[36px] sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer"
              >
                <span className="sm:hidden">Accept</span>
                <span className="hidden sm:inline">Accept All</span>
              </button>
            </div>
          </div>
        </aside>
      ) : (
        /* ── Granular Preferences Centered Modal ── */
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-preferences-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 animate-fade-in overflow-hidden"
          onClick={() => setIsCustomizeOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[min(42rem,calc(100vw-1.5rem))] min-w-0 bg-[var(--modal-bg)] border border-[var(--border-color)] rounded-2xl shadow-xl p-4 sm:p-6 space-y-4 my-auto max-h-[calc(100dvh-2rem)] flex flex-col overflow-hidden"
          >
            <header className="flex items-center justify-between gap-3 border-b border-[var(--border-color)] pb-3 shrink-0 min-w-0 select-none">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <Settings className="w-5 h-5 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <h2 id="cookie-preferences-title" className="font-bold text-sm sm:text-base text-[var(--text-main)] min-w-0">
                  Manage Cookie &amp; Tracking Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomizeOpen(false)}
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                aria-label="Close customization modal"
              >
                <X className="w-5 h-5" />
              </button>
            </header>

            <div className="grid grid-cols-1 gap-3 text-xs min-w-0 max-w-full overflow-y-auto overscroll-contain flex-1 pr-0.5">
              {/* Category 1: Strictly Necessary */}
              <article className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Strictly Necessary</span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--badge-bg)] text-[var(--accent-text)]">
                    Always Active
                  </span>
                </div>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  Required for core workspace features, keeping protected spaces unlocked during your session, and remembering your theme choice.
                </p>
              </article>

              {/* Category 2: Analytics Cookies */}
              <article className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Performance &amp; Analytics</span>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={preferences.analytics}
                      onChange={(e) => setPreferences({ ...preferences, analytics: e.target.checked })}
                      className="sr-only peer"
                      aria-label="Toggle analytics cookies"
                    />
                    <div className="w-8 h-4 bg-[var(--border-color)] rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[var(--border-color)] after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[var(--accent-primary)]"></div>
                  </label>
                </div>
                <p className="text-[var(--text-muted)] leading-relaxed">
                  Aggregated, anonymized visit counts and traffic sources via Google Analytics 4 with IP anonymization enabled.
                </p>
              </article>

              {/* Category 3: Advertising / Marketing */}
              <article className="p-3 sm:p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-color)] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-main)]">Advertising &amp; Partner</span>
                  <label className="relative inline-flex items-center cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={preferences.marketing}
                      onChange={(e) => setPreferences({ ...preferences, marketing: e.target.checked })}
                      className="sr-only peer"
                      aria-label="Toggle advertising cookies"
                    />
                    <div className="w-8 h-4 bg-[var(--border-color)] rounded-full peer peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--accent-primary)] peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-[var(--border-color)] after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-[var(--accent-primary)]"></div>
                  </label>
                </div>
                <p className="text-[var(--text-muted)] leading-relaxed">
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
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] cursor-pointer min-h-[44px] sm:min-h-[36px] w-full sm:w-auto whitespace-nowrap flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  Reject Optional
                </button>
                <button
                  type="button"
                  onClick={handleSaveCustom}
                  className="px-4.5 py-2 text-xs font-semibold rounded-lg bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] inline-flex items-center justify-center gap-1.5 cursor-pointer min-h-[44px] sm:min-h-[36px] w-full sm:w-auto whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]"
                >
                  <Check className="w-3.5 h-3.5" />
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
