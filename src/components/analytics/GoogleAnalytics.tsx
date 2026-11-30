"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const GA_ID = "G-QJ7L4HP72G";
const CONSENT_KEY = "fileshare_cookie_consent";

function isWorkspacePath(pathname: string | null): boolean {
  return Boolean(pathname && (/^\/s\/[^/]+/.test(pathname) || /^\/projects\/[^/]+/.test(pathname)));
}

function hasAnalyticsConsent(): boolean {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    return raw !== null && JSON.parse(raw).analytics === true;
  } catch {
    return false;
  }
}

export function GoogleAnalytics() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    if (isWorkspacePath(pathname)) {
      lastTrackedPath.current = null;
      return;
    }

    function loadGA() {
      if (!hasAnalyticsConsent()) return;

      const win = window as unknown as {
        dataLayer: unknown[];
        gtag: (...args: unknown[]) => void;
      };
      if (!document.getElementById("google-analytics-script")) {
        const script = document.createElement("script");
        script.id = "google-analytics-script";
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        document.head.appendChild(script);

        win.dataLayer = win.dataLayer || [];
        function gtag(...args: unknown[]) {
          win.dataLayer.push(args);
        }
        win.gtag = gtag;
        gtag("js", new Date());
        gtag("config", GA_ID, {
          anonymize_ip: true,
          send_page_view: false,
          allow_google_signals: false,
          allow_ad_personalization_signals: false,
        });
      }

      if (lastTrackedPath.current !== pathname) {
        win.gtag("event", "page_view", { page_path: pathname });
        lastTrackedPath.current = pathname;
      }
    }

    window.addEventListener("cookie_preferences_changed", loadGA);
    loadGA();
    return () => window.removeEventListener("cookie_preferences_changed", loadGA);
  }, [pathname]);

  return null;
}
