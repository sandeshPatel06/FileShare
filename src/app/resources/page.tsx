import type { Metadata } from "next";
import Link from "next/link";
import { FileText, BookOpen, Clock, Tag, ArrowRight, ShieldCheck, Sparkles, Compass } from "lucide-react";
import { getAllArticles } from "@/lib/articles";
import { Footer } from "@/components/Footer";
import { getAppUrl, getDefaultOgImages } from "@/lib/seo";

const appUrl = getAppUrl();

export const revalidate = 86400;

export const metadata: Metadata = {
  title: "Engineering Resources & Guides",
  description: "Explore in-depth engineering articles on real-time collaborative note-taking, secure file vaults, modern Markdown syntax, and privacy-first remote productivity.",
  alternates: {
    canonical: `${appUrl}/resources`,
  },
  openGraph: {
    title: "Knowledge Hub & Guides | FileShare",
    description: "Explore comprehensive guides on collaborative note-taking, file sharing, security, and developer productivity.",
    url: `${appUrl}/resources`,
    siteName: "FileShare",
    locale: "en_US",
    type: "website",
    images: getDefaultOgImages(
      appUrl,
      "FileShare Knowledge Hub: Engineering Resources & Guides"
    ),
  },
  twitter: {
    card: "summary_large_image",
    site: "@SandeshPat007",
    creator: "@SandeshPat007",
    title: "Knowledge Hub & Guides | FileShare",
    description: "Explore in-depth engineering articles on real-time collaborative note-taking, secure file vaults, modern Markdown syntax, and privacy-first remote productivity.",
    images: [`${appUrl}/og-image.png`],
  },
};

export default function ResourcesPage() {
  const articles = getAllArticles();
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: appUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Resources",
        item: `${appUrl}/resources`,
      },
    ],
  };

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbSchema).replace(/</g, "\\u003c"),
        }}
      />
      {/* Header */}
      <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-bold text-sm tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-[var(--accent-primary)] flex items-center justify-center text-white">
              <FileText className="w-4 h-4" />
            </div>
            <span>FileShare</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-4 text-xs font-medium text-[var(--text-muted)]">
            <Link href="/guide" className="hover:text-[var(--text-main)] transition-colors">Guide</Link>
            <Link href="/about" className="hover:text-[var(--text-main)] transition-colors">About</Link>
            <Link href="/contact" className="hover:text-[var(--text-main)] transition-colors">Contact</Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-12 w-full">
        <div className="mb-12 border-b border-[var(--border-color)] pb-8">
          <div className="glass-layer-1 inline-flex items-center gap-2 px-4 py-1 rounded-md text-xs font-mono text-[var(--text-muted)] mb-4">
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>Knowledge Base & Practical Guides</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            FileShare Resources & Practical Guides
          </h1>
          <p className="max-w-2xl text-sm text-[var(--text-muted)]">
            Practical workflows, security best practices, and productivity blueprints for teams, students, and privacy-conscious collaborators.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="glass-layer-1 px-4 py-1 rounded-full text-[var(--text-subtle)] dark:text-[var(--text-muted)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[var(--status-success-text)]" /> Production-tested workflows
            </span>
            <span className="glass-layer-1 px-4 py-1 rounded-full text-[var(--text-subtle)] dark:text-[var(--text-muted)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--accent-primary)]" /> Practical workflows & templates
            </span>
          </div>
        </div>

        {/* Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-8">
          {articles.map((article) => (
            <article
              key={article.slug}
              className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4 text-xs text-[var(--text-muted)]">
                  <span className="glass-layer-1 inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-xs text-[var(--accent-primary)]">
                    <Tag className="w-3 h-3" />
                    {article.category}
                  </span>
                  <span className="flex items-center gap-1 text-[var(--text-subtle)] dark:text-[var(--text-muted)]">
                    <Clock className="w-3 h-3" />
                    {article.readTime}
                  </span>
                </div>

                <h2 className="text-xl font-bold tracking-tight mb-2 text-[var(--text-main)] group-hover:text-[var(--accent-primary)] transition-colors">
                  <Link href={`/resources/${article.slug}`}>
                    {article.title}
                  </Link>
                </h2>

                <p className="text-sm text-[var(--text-muted)] mb-4">
                  {article.description}
                </p>
              </div>

              <div className="pt-4 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
                <span className="text-[var(--text-subtle)] dark:text-[var(--text-muted)] font-mono">
                  {article.date}
                </span>
                <Link
                  href={`/resources/${article.slug}`}
                  className="font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:gap-2 transition-all"
                >
                  Read Article <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        {/* CTA Section */}
        <div className="glass-layer-2 mt-12 rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto">
          <Compass className="w-8 h-8 text-[var(--accent-primary)] mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Put These Workflows Into Practice</h2>
          <p className="text-sm text-[var(--text-muted)] mb-6 max-w-lg mx-auto">
            Create an instant, anonymous workspace in one click. Collaborate live on Markdown notes, render Mermaid diagrams, and upload files up to 500MB.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-2 min-h-12 rounded-xl bg-[var(--accent-primary)] text-white text-sm font-semibold hover:opacity-90 transition-opacity"
          >
            Launch Instant Workspace
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
