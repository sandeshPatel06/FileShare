import type { Metadata, Viewport } from "next";
import "./globals.css";
import dynamic from "next/dynamic";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AdaptiveFontLoader } from "@/components/AdaptiveFontLoader";
import { AmbientBackground } from "@/components/AmbientBackground";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { getAppUrl, getDefaultOgImages, getDefaultTwitter } from "@/lib/seo";

const ToastProvider = dynamic(() => import("@/components/ui/Toast").then((m) => m.ToastProvider));
const CookieConsent = dynamic(() => import("@/components/ui/CookieConsent").then((m) => m.CookieConsent));

const appUrl = getAppUrl();

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#080b10" },
    { media: "(prefers-color-scheme: light)", color: "#f4f7fb" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "Live Notes & 500MB File Sharing, No Sign-Up",
    template: "%s | FileShare",
  },
  description: "Write Markdown notes together in real time and share files up to 500MB from one link. No account or email needed.",
  applicationName: "FileShare",
  appleWebApp: {
    capable: true,
    title: "FileShare",
    statusBarStyle: "default",
  },
  keywords: [
    "online notepad",
    "online notepad without login",
    "real-time collaborative notes",
    "live markdown editor online",
    "instant shared notepad",
    "temporary notes sharing",
    "collaborative markdown scratchpad",
    "free web notepad live sync",
    "anonymous text editor",
    "online notepad with link",
    "file share text",
    "text sharing online",
    "share text with a link",
    "text to link sharing",
    "live text sharing",
    "live URL sharing",
    "real-time URL sharing",
    "instant URL sharing",
    "shareable text URL",
    "temporary link sharing",
    "online clipboard sharing",
    "paste text online",
    "online text transfer",
    "send text from phone to PC",
    "transfer text between devices",
    "cross-device text sharing",
    "QR text sharing",
    "anonymous text sharing",
    "temporary notes link",
    "shared URL notepad",
    "live shared notes",
    "collaborative text editor",
    "file share",
    "free file sharing no registration",
    "anonymous file transfer",
    "send large files up to 500mb free",
    "temporary file upload vault",
    "quick file share online",
    "secure file storage without account",
    "qr code file transfer pc to mobile",
    "instant file transfer link",
    "file drop without login",
    "drag and drop file sharing",
    "large file transfer without account",
    "quick file transfer online",
    "pastebin alternative no login",
    "share code snippets with syntax highlighting",
    "online mermaid diagram renderer",
    "developer scratchpad with markdown",
    "instant code sharing tool",
    "password protected notes sharing",
    "secure temporary file vault",
    "ephemeral workspace",
    "private shared notepad with password",
    "zero registration file transfer",
  ],
  authors: [{ name: "Sandesh Patel" }],
  creator: "Sandesh Patel",
  publisher: "FileShare",
  category: "Productivity",
  alternates: {
    canonical: appUrl,
    types: {
      "application/rss+xml": `${appUrl}/feed.xml`,
    },
  },
  icons: {
    icon: [
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/manifest.json",
  openGraph: {
    title: "Live Notes & 500MB File Sharing, No Sign-Up | FileShare",
    description: "Collaborate on Markdown notes in real time and share files up to 500MB without registration.",
    url: appUrl,
    siteName: "FileShare",
    locale: "en_US",
    type: "website",
    images: getDefaultOgImages(
      appUrl,
      "FileShare: Real-Time Notes & File Sharing Vault"
    ),
  },
  twitter: getDefaultTwitter({
    title: "Live Notes & 500MB File Sharing, No Sign-Up | FileShare",
    description: "Real-time Markdown notes and secure 500MB file sharing with no sign-up required.",
    imageAlt: "FileShare: Real-Time Notes & File Sharing Vault",
  }),
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: "FAwpNypqtvK6LiCHZQk4SWhP2nl8wYOqZ_XjFRVnVhU",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${appUrl}/#website`,
        "url": appUrl,
        "name": "FileShare",
        "alternateName": ["FileShare Online", "FileShare Notepad", "FileShare Vault"],
        "description": "Free instant real-time collaborative notepad and secure 500MB file sharing with zero registration.",
        "publisher": {
          "@id": `${appUrl}/#organization`,
        },
        "inLanguage": "en-US",
      },
      {
        "@type": "Organization",
        "@id": `${appUrl}/#organization`,
        "name": "SHP Technology",
        "url": appUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${appUrl}/icon-512.png`,
          "width": 512,
          "height": 512,
        },
        "sameAs": [
          "https://github.com/sandeshPatel06/file-share",
          "https://x.com/SandeshPat007",
        ],
        "founder": {
          "@type": "Person",
          "name": "Sandesh Patel",
        },
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "1st floor, SHP Technology, Near Underground Bridge, Madan Mahal Station",
          "addressLocality": "Jabalpur",
          "addressRegion": "Madhya Pradesh",
          "postalCode": "482001",
          "addressCountry": "IN",
        },
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Font origins: preconnect once (cheap). Tier stylesheets are
            injected at runtime by the bootstrap below + AdaptiveFontLoader. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* Favicon tags for search engine bots and crawlers */}
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
        <link rel="icon" type="image/svg+xml" href="/icon.svg" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        {/*
          Network-aware font bootstrap: runs synchronously pre-paint:
          1. Reuses the cached tier (24h TTL) when fresh.
          2. Else classifies via Network Information API (sync, zero bytes).
          3. Top tier ("full") first when the network allows it.
          4. Non-blocking stylesheet fetch (media=print trick) so slow
             networks never block first paint on fonts.
          Keep in sync with src/lib/fonts.ts (TIER_STYLESHEETS + TTL).
        */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var FULL="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700&display=swap";var BAL="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;700&family=JetBrains+Mono:wght@400;700&display=swap";var c=navigator.connection||{};var t=null;try{var s=localStorage.getItem("fs-font-tier"),ts=+localStorage.getItem("fs-font-tier-ts");if((s==="full"||s==="balanced"||s==="lite")&&Date.now()-ts<864e5)t=s;}catch(e){}var tier=t;if(!tier){if(c.saveData||c.effectiveType==="slow-2g"||c.effectiveType==="2g"||(typeof c.downlink==="number"&&c.downlink<0.8))tier="lite";else if(c.effectiveType==="3g"||(typeof c.downlink==="number"&&c.downlink<2.5)||(typeof c.rtt==="number"&&c.rtt>400)||(typeof navigator.deviceMemory==="number"&&navigator.deviceMemory<=2)||(typeof navigator.hardwareConcurrency==="number"&&navigator.hardwareConcurrency<=2))tier="balanced";else tier="full";}document.documentElement.dataset.fontTier=tier;var url=tier==="full"?FULL:(tier==="balanced"?BAL:null);if(url){var l=document.createElement("link");l.id="adaptive-font-css";l.rel="stylesheet";l.href=url;l.media="print";l.onload=function(){l.media="all";};document.head.appendChild(l);setTimeout(function(){l.media="all";},3000);}}catch(e){}})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
        {/* Google Consent Mode v2 Initialization (GDPR & DPDP Act 2023 Default Denied with wait_for_update) */}
        <script
          id="google-consent-mode"
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('consent', 'default', {
                'analytics_storage': 'denied',
                'ad_storage': 'denied',
                'ad_user_data': 'denied',
                'ad_personalization': 'denied',
                'wait_for_update': 500
              });
            `,
          }}
        />
        {/* Google AdSense Site Verification & Account Meta */}
        <meta name="google-adsense-account" content="ca-pub-4947821599815451" />
      </head>
      <body className="relative antialiased bg-[var(--bg-main)] text-[var(--text-main)] min-h-dvh font-sans transition-colors duration-200">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[var(--btn-primary-bg)] focus:text-white focus:rounded-md focus:shadow-lg focus:outline-none text-sm font-semibold"
        >
          Skip to main content
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme={process.env.NEXT_PUBLIC_DEFAULT_THEME || "dark"}
          enableSystem={false}
        >
          <AmbientBackground />
          <div id="main-content" tabIndex={-1} className="relative z-10 outline-none min-h-dvh flex flex-col">
            {children}
          </div>
          <AdaptiveFontLoader />
          <ToastProvider />
          <CookieConsent />
          <GoogleAnalytics />
        </ThemeProvider>
      </body>
    </html>
  );
}
