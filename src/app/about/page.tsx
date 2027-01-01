import type { Metadata } from "next";
import Link from "next/link";
import {
  FileText,
  Shield,
  Globe,
  Users,
  HardDrive,
  Code2,
  Cpu,
  HeartHandshake,
  ArrowRight,
  Building2,
} from "lucide-react";
import dynamic from "next/dynamic";
import { Footer } from "@/components/Footer";
import { getAppUrl, getDefaultOgImages } from "@/lib/seo";
import { ADSENSE_SLOTS } from "@/lib/ads";

const AdSenseScript = dynamic(() => import("@/components/ads/AdSenseScript").then((m) => m.AdSenseScript));
const AdBanner = dynamic(() => import("@/components/ads/AdBanner").then((m) => m.AdBanner));

const appUrl = getAppUrl();

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "About Us | Architecture & Privacy",
  description: "Learn why FileShare was created: our mission, how it works, our privacy values, and what makes it different.",
  alternates: {
    canonical: `${appUrl}/about`,
  },
  openGraph: {
    title: "About Us | Architecture & Privacy",
    description: "Learn why FileShare was created: our mission, how it works, and our privacy values.",
    url: `${appUrl}/about`,
    siteName: "FileShare",
    locale: "en_US",
    type: "website",
    images: getDefaultOgImages(
      appUrl,
      "About FileShare: Mission, Architecture & Privacy Values"
    ),
  },
  twitter: {
    card: "summary_large_image",
    site: "@SandeshPat007",
    creator: "@SandeshPat007",
    title: "About Us | Architecture & Privacy",
    description: "Learn why FileShare was created: our mission, how it works, and our privacy values.",
    images: [`${appUrl}/og-image.png`],
  },
};

export default function AboutPage() {
  const aboutSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "AboutPage",
        "@id": `${appUrl}/about#webpage`,
        "url": `${appUrl}/about`,
        "name": "About FileShare: Engineering Mission, Architecture & Privacy Values",
        "description": "Learn why FileShare was created: our mission, how it works, our privacy values, and what makes it different.",
        "isPartOf": {
          "@type": "WebSite",
          "@id": `${appUrl}/#website`,
          "name": "FileShare",
          "url": appUrl,
        },
        "inLanguage": "en-US",
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${appUrl}/about#breadcrumb`,
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": appUrl,
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "About",
            "item": `${appUrl}/about`,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(aboutSchema) }}
      />
      {/* Conditionally load AdSense on this publisher about page */}
      <AdSenseScript />

      {/* Header */}
      <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-sm tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <span>FileShare</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-4 text-xs font-medium text-[var(--text-muted)]">
            <Link href="/resources" className="hover:text-[var(--text-main)] transition-colors">Resources</Link>
            <Link href="/guide" className="hover:text-[var(--text-main)] transition-colors">Guide</Link>
            <Link href="/contact" className="hover:text-[var(--text-main)] transition-colors">Contact</Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-12 w-full">
        {/* Hero Title */}
        <div className="mb-12 border-b border-[var(--border-color)] pb-8">
          <div className="glass-layer-1 inline-flex items-center gap-2 px-4 py-1 rounded-md text-xs font-mono text-[var(--text-muted)] mb-4">
            <Globe className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Built by SHP Technology</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            About FileShare
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Fast, zero-login workspaces for live Markdown notes and instant file sharing up to 500 MB.
          </p>
        </div>

        <div className="space-y-8 text-sm">
          {/* Section: Why FileShare Exists */}
          <section className="glass-layer-2 p-6 sm:p-8 rounded-2xl space-y-4">
            <h2 className="text-xl font-bold text-[var(--text-main)]">
              Why We Built FileShare
            </h2>
            <p className="text-[var(--text-muted)]">
              Sharing a quick note, a code snippet, or a large video or archive between two devices should take seconds. Yet most services require an account, email confirmations, software downloads, or strict 25 MB email limits.
            </p>
            <p className="text-[var(--text-muted)]">
              FileShare was built by <strong>Sandesh Patel</strong> at <strong>SHP Technology</strong> in <strong>Jabalpur, Madhya Pradesh, India</strong>, to eliminate that friction. Open any link, share it with peers, and start typing or uploading immediately — no signups, no passwords to manage, and no setup friction.
            </p>
          </section>

          {/* Section: Who It Is For */}
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-[var(--text-main)]">
              Designed for Simplicity and Speed
            </h2>
            <p className="text-[var(--text-muted)]">
              FileShare keeps the focus on instant utility:
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-6">
              <div className="glass-layer-2 p-6 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] flex items-center justify-center mb-4">
                  <Code2 className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm mb-2 text-[var(--text-main)]">Developers &amp; Students</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Jot down meeting notes, debug code snippets with syntax highlighting, and preview Mermaid diagrams together in real time.
                </p>
              </div>

              <div className="glass-layer-2 p-6 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] flex items-center justify-center mb-4">
                  <HardDrive className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm mb-2 text-[var(--text-main)]">Cross-Device Transfers</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Move photos, PDFs, archives, and build artifacts up to 500 MB between your phone, laptop, and desktop using a simple URL or QR code.
                </p>
              </div>

              <div className="glass-layer-2 p-6 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] flex items-center justify-center mb-4">
                  <Shield className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm mb-2 text-[var(--text-main)]">Privacy-First Sharing</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  No accounts, no email addresses, and no phone numbers required. Add an optional passphrase whenever a workspace needs extra privacy.
                </p>
              </div>

              <div className="glass-layer-2 p-6 rounded-xl">
                <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] flex items-center justify-center mb-4">
                  <Users className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-sm mb-2 text-[var(--text-main)]">Workshops &amp; Presentations</h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Distribute slide decks, workshop exercises, and links to an entire room in seconds without managing attendee permissions.
                </p>
              </div>
            </div>
          </section>

          {/* Section: How It Works */}
          <section className="glass-layer-2 p-6 sm:p-8 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <Cpu className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" />
              <h2 className="text-xl font-bold text-[var(--text-main)] min-w-0">
                How It Works Under the Hood
              </h2>
            </div>
            <p className="text-[var(--text-muted)]">
              We keep the architecture lightweight and reliable so your workspaces load instantly and update without lag:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[var(--text-muted)]">
              <article className="glass-layer-1 p-4 rounded-xl">
                <h3 className="font-bold text-sm text-[var(--text-main)] mb-2">Instant Live Sync</h3>
                <p>When you type, updates appear instantly on connected screens without needing to refresh.</p>
              </article>

              <article className="glass-layer-1 p-4 rounded-xl">
                <h3 className="font-bold text-sm text-[var(--text-main)] mb-2">Hybrid Database</h3>
                <p>Powered by PostgreSQL and high-performance SQLite for dependable, lightning-fast response times.</p>
              </article>

              <article className="glass-layer-1 p-4 rounded-xl">
                <h3 className="font-bold text-sm text-[var(--text-main)] mb-2">500 MB Vault Storage</h3>
                <p>Uploads stream safely to Backblaze B2 cloud storage with local disk fallbacks, supporting partial downloads and fast resume.</p>
              </article>

              <article className="glass-layer-1 p-4 rounded-xl">
                <h3 className="font-bold text-sm text-[var(--text-main)] mb-2">Passphrase Protection</h3>
                <p>Workspaces can be protected with a custom passphrase (hashed using bcrypt). Unlocked sessions are strictly scoped to your current browser tab.</p>
              </article>
            </div>
          </section>

          {/* Safe In-Content Ad Unit */}
          <AdBanner slot={ADSENSE_SLOTS.about} className="max-w-3xl mx-auto" />

          {/* Section: Values & Monetization */}
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <HeartHandshake className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" />
              <h2 className="text-xl font-bold text-[var(--text-main)] min-w-0">
                Our Values &amp; Free Access
              </h2>
            </div>
            <p className="text-[var(--text-muted)]">
              FileShare is 100% free to use. We do not sell user data or lock essential features behind paywalls.
            </p>
            <p className="text-[var(--text-muted)]">
              To cover server, cloud storage, and bandwidth costs, we display non-intrusive ads via Google AdSense solely on public pages (like our Guide, Resources, and About pages).
            </p>
            <div className="glass-layer-2 p-4 rounded-xl text-xs text-[var(--text-muted)] space-y-2">
              <div className="font-semibold text-[var(--text-main)]">Our Clear Promises:</div>
              <ul className="list-disc pl-6 space-y-1">
                <li><strong>No ads inside workspaces:</strong> Your editor and file vaults remain clean and distraction-free.</li>
                <li><strong>No misleading banners:</strong> We never use deceptive popups or disguised download buttons.</li>
                <li><strong>Zero workspace tracking:</strong> We do not inject tracking or advertising scripts inside active workspaces.</li>
              </ul>
            </div>
          </section>

          {/* About the Developer & Company */}
          <section className="glass-layer-2 p-6 sm:p-8 rounded-2xl space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 shrink-0 text-[var(--accent-primary)]" />
              <h2 className="text-xl font-bold text-[var(--text-main)] min-w-0">
                About the Developer
              </h2>
            </div>
            <p className="text-[var(--text-muted)]">
              FileShare is built and maintained by <strong>Sandesh Patel</strong> under <strong>SHP Technology</strong>, based in Jabalpur, Madhya Pradesh, India.
            </p>
            <p className="text-sm text-[var(--text-muted)]">
              Have feedback, questions, or ideas? Visit our{" "}
              <Link href="/contact" className="text-[var(--accent-primary)] hover:underline font-medium">
                Contact &amp; Support page
              </Link>{" "}
              or email us at{" "}
              <a href="mailto:sandeshpatel.sp.93@gmail.com" className="text-[var(--accent-primary)] hover:underline font-medium">
                sandeshpatel.sp.93@gmail.com
              </a>.
            </p>
            <p className="flex flex-wrap gap-4 text-sm">
              <a
                href="https://github.com/sandeshPatel06"
                rel="me"
                className="text-[var(--accent-primary)] hover:underline"
              >
                GitHub
              </a>
              <a
                href="https://x.com/SandeshPat007"
                rel="me"
                className="text-[var(--accent-primary)] hover:underline"
              >
                X
              </a>
            </p>
          </section>

          {/* Call to action */}
          <section className="glass-layer-2 p-6 sm:p-8 rounded-2xl text-center">
            <h2 className="text-xl font-bold mb-2 text-[var(--text-main)]">
              Start Sharing Instantly
            </h2>
            <p className="text-sm text-[var(--text-muted)] mb-6 max-w-md mx-auto">
              Launch a live workspace in seconds or browse our technical guides.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/"
                className="w-full sm:w-auto px-6 py-2 min-h-12 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity inline-flex items-center justify-center gap-2"
              >
                Create Instant Space
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/resources"
                className="glass-layer-1 w-full sm:w-auto px-6 py-2 min-h-12 rounded-xl text-sm font-semibold hover:bg-[var(--bg-card-hover)] transition-colors inline-flex items-center justify-center"
              >
                Read Technical Guides
              </Link>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
