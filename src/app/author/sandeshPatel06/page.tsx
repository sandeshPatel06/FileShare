import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Clock,
  ExternalLink,
  FolderGit2,
  MapPin,
  Tag,
} from "lucide-react";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import { getAllArticles } from "@/lib/articles";
import { AUTHOR } from "@/lib/author";
import { buildPageMetadata, createBreadcrumbSchema, getAppUrl } from "@/lib/seo";

const appUrl = getAppUrl();

export const revalidate = 86400;

export const metadata: Metadata = buildPageMetadata({
  path: AUTHOR.path,
  title: `${AUTHOR.name} (@${AUTHOR.githubUsername}) — Author Profile`,
  socialTitle: `${AUTHOR.name} (@${AUTHOR.githubUsername}) | FileShare Author`,
  description: `Verified GitHub author profile for ${AUTHOR.name} (@${AUTHOR.githubUsername}), creator of FileShare. ${AUTHOR.bio}.`,
  imagePath: `${AUTHOR.path}/opengraph-image`,
  imageAlt: `${AUTHOR.name} (@${AUTHOR.githubUsername}) Author Profile on FileShare`,
  ogType: "website",
});

export default function AuthorProfilePage() {
  const articles = getAllArticles().filter(
    (article) => article.authorSlug === AUTHOR.slug
  );
  const authorPageUrl = `${appUrl}${AUTHOR.path}`;

  const profileSchema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": `${authorPageUrl}#profile`,
        url: authorPageUrl,
        name: `${AUTHOR.name} (@${AUTHOR.githubUsername})`,
        mainEntity: {
          "@id": `${authorPageUrl}#person`,
        },
        isPartOf: {
          "@type": "WebSite",
          "@id": `${appUrl}/#website`,
          name: "FileShare",
          url: appUrl,
        },
      },
      {
        "@type": "Person",
        "@id": `${authorPageUrl}#person`,
        name: AUTHOR.name,
        alternateName: AUTHOR.githubUsername,
        url: authorPageUrl,
        image: AUTHOR.avatarUrl,
        description: AUTHOR.bio,
        worksFor: {
          "@type": "Organization",
          name: AUTHOR.company,
        },
        homeLocation: {
          "@type": "Place",
          name: AUTHOR.location,
        },
        sameAs: [
          AUTHOR.githubUrl,
          AUTHOR.linkedinUrl,
          AUTHOR.twitterUrl,
        ],
      },
      createBreadcrumbSchema([
        { name: "Home", url: appUrl },
        { name: "Resources", url: `${appUrl}/resources` },
        { name: AUTHOR.name, url: authorPageUrl },
      ]),
    ],
  };

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col transition-colors duration-200">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(profileSchema).replace(/</g, "\\u003c"),
        }}
      />

      <SiteHeader maxWidthClass="max-w-5xl" />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <Link href="/resources" className="hover:underline">Resources</Link>
          <span aria-hidden="true"> / </span>
          <span className="text-[var(--text-main)]">Author: {AUTHOR.name}</span>
        </nav>

        {/* Verified GitHub Author Header Card */}
        <section className="glass-layer-2 rounded-2xl p-6 sm:p-8 mb-10">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={AUTHOR.avatarUrl}
              alt={`${AUTHOR.name} (@${AUTHOR.githubUsername}) GitHub profile photo`}
              width={96}
              height={96}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-[var(--border-color)] shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-4xl font-bold tracking-tight text-[var(--text-main)]">
                  {AUTHOR.name}
                </h1>
                <span className="glass-layer-1 px-3 py-1 rounded-full font-mono text-xs text-[var(--accent-primary)]">
                  @{AUTHOR.githubUsername}
                </span>
              </div>

              <p className="text-sm text-[var(--text-muted)] max-w-2xl">
                {AUTHOR.bio}
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  <span>{AUTHOR.company}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  <span>{AUTHOR.location}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <a
                  href={AUTHOR.githubUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="glass-layer-1 inline-flex items-center gap-2 px-4 py-2 min-h-11 rounded-xl text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <span>GitHub</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </a>
                <a
                  href={AUTHOR.linkedinUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="glass-layer-1 inline-flex items-center gap-2 px-4 py-2 min-h-11 rounded-xl text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <span>LinkedIn</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </a>
                <a
                  href={AUTHOR.twitterUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="glass-layer-1 inline-flex items-center gap-2 px-4 py-2 min-h-11 rounded-xl text-xs font-semibold text-[var(--text-main)] hover:border-[var(--accent-primary)] transition-colors"
                >
                  <span>X ({AUTHOR.twitterHandle})</span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Public Repositories */}
        <section className="mb-12">
          <div className="flex items-center gap-2 mb-4">
            <FolderGit2 className="w-5 h-5 text-[var(--accent-primary)]" aria-hidden="true" />
            <h2 className="text-xl font-bold text-[var(--text-main)]">
              Public GitHub Repositories
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {AUTHOR.repositories.map((repo) => (
              <div
                key={repo.fullName}
                className="glass-layer-2 rounded-2xl p-6 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold text-[var(--text-main)]">
                      {repo.fullName}
                    </h3>
                    <a
                      href={repo.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline min-h-9"
                    >
                      <span>Source</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                  <p className="text-sm text-[var(--text-muted)]">
                    {repo.description}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {repo.topics.map((topic) => (
                    <span
                      key={topic}
                      className="glass-layer-1 px-2.5 py-1 rounded-md font-mono text-xs text-[var(--text-muted)]"
                    >
                      {topic}
                    </span>
                  ))}
                  {repo.homepage && (
                    <a
                      href={repo.homepage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                    >
                      <span>Live Demo</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Published Articles by SANDESH-PATEL */}
        <section>
          <h2 className="text-xl font-bold text-[var(--text-main)] mb-6">
            Published Engineering Articles ({articles.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {articles.map((article) => (
              <article
                key={article.slug}
                className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4 text-xs text-[var(--text-muted)]">
                    <span className="glass-layer-1 inline-flex items-center gap-2 px-3 py-1 rounded-full font-mono text-xs text-[var(--accent-primary)]">
                      <Tag className="w-3 h-3" aria-hidden="true" />
                      {article.category}
                    </span>
                    <span className="flex items-center gap-1 text-[var(--text-subtle)] dark:text-[var(--text-muted)]">
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {article.readTime}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold tracking-tight mb-2 text-[var(--text-main)] group-hover:text-[var(--accent-primary)] transition-colors">
                    <Link href={`/resources/${article.slug}`}>
                      {article.title}
                    </Link>
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] mb-4">
                    {article.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-[var(--border-color)] flex items-center justify-between text-xs">
                  <time dateTime={article.publishedAt} className="text-[var(--text-subtle)] dark:text-[var(--text-muted)] font-mono">
                    {article.date}
                  </time>
                  <Link
                    href={`/resources/${article.slug}`}
                    className="font-semibold text-[var(--accent-primary)] inline-flex items-center gap-1 hover:gap-2 transition-all min-h-9"
                  >
                    Read Article <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
