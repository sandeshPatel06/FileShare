import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, ArrowRight, Compass, User } from "lucide-react";
import { getAllArticles } from "@/lib/articles";
import { AUTHOR } from "@/lib/author";
import { Footer } from "@/components/Footer";
import { ResourcesCatalog } from "@/components/ResourcesCatalog";
import { SiteHeader } from "@/components/SiteHeader";
import { buildPageMetadata, createBreadcrumbSchema, getAppUrl } from "@/lib/seo";

const appUrl = getAppUrl();

export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  path: "/resources",
  title: "Engineering Blog & Technical Guides",
  socialTitle: "Engineering Blog & Technical Guides | FileShare",
  description:
    "Verified engineering articles on real-time Server-Sent Events sync, streaming multipart uploads & PKZIP export, CommonMark/GFM, and privacy-conscious temporary workspaces.",
  imagePath: "/resources/opengraph-image",
  imageAlt: "FileShare Engineering Blog & Technical Guides",
});

export default function ResourcesPage() {
  const articles = getAllArticles();
  const collectionSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${appUrl}/resources#blog`,
        url: `${appUrl}/resources`,
        name: "FileShare Engineering Blog & Guides",
        description:
          "Research-driven technical articles on real-time collaboration, Markdown rendering, streaming file delivery, and ephemeral workspace security.",
        author: {
          "@type": "Person",
          name: AUTHOR.name,
          url: `${appUrl}${AUTHOR.path}`,
          sameAs: [AUTHOR.githubUrl, AUTHOR.linkedinUrl, AUTHOR.twitterUrl],
        },
        blogPost: articles.map((article) => ({
          "@type": "BlogPosting",
          headline: article.title,
          url: `${appUrl}/resources/${article.slug}`,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
          author: {
            "@type": "Person",
            name: AUTHOR.name,
            url: `${appUrl}${AUTHOR.path}`,
          },
        })),
      },
      {
        "@type": "CollectionPage",
        "@id": `${appUrl}/resources#collection`,
        url: `${appUrl}/resources`,
        name: "FileShare Engineering Blog & Guides",
        mainEntity: {
          "@type": "ItemList",
          itemListElement: articles.map((article, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            url: `${appUrl}/resources/${article.slug}`,
            name: article.title,
          })),
        },
      },
      createBreadcrumbSchema([
        { name: "Home", url: appUrl },
        { name: "Resources", url: `${appUrl}/resources` },
      ]),
    ],
  };

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(collectionSchema).replace(/</g, "\\u003c"),
        }}
      />

      <SiteHeader maxWidthClass="max-w-5xl" />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <span>Resources</span>
        </nav>

        <div className="mb-10 border-b border-[var(--border-color)] pb-8">
          <div className="glass-layer-1 inline-flex items-center gap-2 px-4 py-1 rounded-md text-xs font-mono text-[var(--text-muted)] mb-4">
            <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
            <span>Engineering Blog &amp; Practical Guides</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            FileShare Blog &amp; Technical Guides
          </h1>
          <p className="max-w-2xl text-sm text-[var(--text-muted)]">
            Technical deep dives on FileShare&apos;s real architecture, Markdown workflows, streaming 500 MB uploads, and honest privacy trade-offs.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
            <Link
              href={AUTHOR.path}
              className="glass-layer-1 px-4 py-2 min-h-10 rounded-full text-[var(--text-main)] hover:border-[var(--accent-primary)] transition-colors inline-flex items-center gap-2"
            >
              <User className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>Author: {AUTHOR.name} (@{AUTHOR.githubUsername})</span>
            </Link>
            <a
              href="/feed.xml"
              className="glass-layer-1 px-4 py-2 min-h-10 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors inline-flex items-center gap-2 font-mono"
            >
              RSS Feed
            </a>
          </div>
        </div>

        <ResourcesCatalog articles={articles} />

        <div className="glass-layer-2 mt-12 rounded-2xl p-6 sm:p-8 text-center max-w-2xl mx-auto">
          <Compass className="w-8 h-8 text-[var(--accent-primary)] mx-auto mb-4" aria-hidden="true" />
          <h2 className="text-xl font-bold mb-2">Open a Shared Workspace</h2>
          <p className="text-sm text-[var(--text-muted)] mb-6 max-w-lg mx-auto">
            Create an instant link for live Markdown notes, Mermaid diagrams, and file uploads up to 500 MB with no signup.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-2 min-h-12 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white text-sm font-semibold transition-colors"
          >
            Create Instant Space
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
