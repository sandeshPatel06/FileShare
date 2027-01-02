import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Clock,
  Tag,
  Calendar,
  User,
  ArrowRight,
  ExternalLink,
  BookMarked,
} from "lucide-react";
import { getArticleBySlug, getAllArticles } from "@/lib/articles";
import { AUTHOR } from "@/lib/author";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { AdSenseScript } from "@/components/ads/AdSenseScript";
import { AdBanner } from "@/components/ads/AdBanner";
import { Footer } from "@/components/Footer";
import { SiteHeader } from "@/components/SiteHeader";
import {
  createBreadcrumbSchema,
  getAppUrl,
  getDefaultOgImages,
  getDefaultTwitter,
} from "@/lib/seo";
import { ADSENSE_SLOTS } from "@/lib/ads";

interface Props {
  params: Promise<{ slug: string }>;
}

const appUrl = getAppUrl();

export async function generateStaticParams() {
  return getAllArticles().map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return {
      title: "Article Not Found | FileShare",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const canonicalUrl = `${appUrl}/resources/${slug}`;
  const authorUrl = `${appUrl}${AUTHOR.path}`;
  const ogImages = getDefaultOgImages(
    appUrl,
    `${article.title} — FileShare`,
    `/resources/${slug}/opengraph-image`
  );

  return {
    title: {
      absolute: `${article.seoTitle} | FileShare`,
    },
    description: article.description,
    keywords: article.keywords,
    authors: [{ name: AUTHOR.name, url: authorUrl }],
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${article.seoTitle} | FileShare`,
      description: article.description,
      url: canonicalUrl,
      siteName: "FileShare",
      locale: "en_US",
      type: "article",
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      authors: [authorUrl],
      section: article.category,
      tags: article.keywords,
      images: ogImages,
    },
    twitter: getDefaultTwitter({
      title: `${article.seoTitle} | FileShare`,
      description: article.description,
      image: ogImages[0].url,
      imageAlt: ogImages[0].alt,
    }),
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const allArticles = getAllArticles();
  const sameCategory = allArticles.filter(
    (a) => a.slug !== article.slug && a.category === article.category
  );
  const otherCategory = allArticles.filter(
    (a) => a.slug !== article.slug && a.category !== article.category
  );
  const relatedArticles = [...sameCategory, ...otherCategory].slice(0, 3);

  const guideSectionByCategory = {
    Collaboration: "section-5",
    Security: "section-7",
    Productivity: "section-1",
    "Developer Tools": "section-4",
  } as const;
  const guideHref = `/guide#${guideSectionByCategory[article.category]}`;

  const canonicalUrl = `${appUrl}/resources/${slug}`;
  const authorUrl = `${appUrl}${AUTHOR.path}`;
  const ogImageUrl = `${appUrl}/resources/${slug}/opengraph-image`;

  const blogPostingSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    description: article.description,
    url: canonicalUrl,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
    articleSection: article.category,
    keywords: article.keywords.join(", "),
    author: {
      "@type": "Person",
      name: AUTHOR.name,
      alternateName: AUTHOR.githubUsername,
      url: authorUrl,
      sameAs: [AUTHOR.githubUrl, AUTHOR.linkedinUrl, AUTHOR.twitterUrl],
    },
    publisher: {
      "@type": "Organization",
      name: "FileShare",
      url: appUrl,
      logo: {
        "@type": "ImageObject",
        url: `${appUrl}/icon-512.png`,
        width: 512,
        height: 512,
      },
    },
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    wordCount: article.wordCount,
    image: {
      "@type": "ImageObject",
      url: ogImageUrl,
      width: 1200,
      height: 630,
    },
    ...(article.references.length > 0
      ? {
          citation: article.references.map((ref) => ref.url),
        }
      : {}),
  };

  const breadcrumbJsonLd = createBreadcrumbSchema([
    { name: "Home", url: appUrl },
    { name: "Resources", url: `${appUrl}/resources` },
    { name: article.title, url: canonicalUrl },
  ]);

  // Split article content at natural mid-point section break (---)
  const sections = article.content.split(/\n---\n/);
  const midPoint = sections.length > 2 ? Math.floor(sections.length / 2) : 1;
  const firstHalf = sections.slice(0, midPoint).join("\n\n---\n\n");
  const secondHalf = sections.slice(midPoint).join("\n\n---\n\n");

  const showResourceAd =
    article.wordCount >= 650 &&
    firstHalf.trim().length >= 1200 &&
    secondHalf.trim().length >= 900;

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col transition-colors duration-200">
      <AdSenseScript />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(blogPostingSchema).replace(/</g, "\\u003c"),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <SiteHeader maxWidthClass="max-w-4xl" />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 w-full">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <Link href="/resources" className="hover:underline">Resources</Link>
          <span aria-hidden="true"> / </span>
          <span className="text-[var(--text-main)]">{article.category}</span>
        </nav>

        {/* Article Header */}
        <header className="border-b border-[var(--border-color)] pb-6 mb-8">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span className="glass-layer-1 inline-flex items-center gap-1 px-3 py-1 rounded-full font-mono text-xs text-[var(--accent-primary)]">
              <Tag className="w-3 h-3" aria-hidden="true" />
              {article.category}
            </span>
            <span className="text-xs text-[var(--text-subtle)]" aria-hidden="true">•</span>
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {article.readTime}
            </span>
            <span className="text-xs text-[var(--text-subtle)]" aria-hidden="true">•</span>
            <time
              dateTime={article.publishedAt}
              className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]"
            >
              <Calendar className="w-3 h-3" aria-hidden="true" />
              {article.date}
            </time>
          </div>

          <h1 className="text-4xl font-bold tracking-tight mb-4 text-[var(--text-main)]">
            {article.title}
          </h1>

          <p className="text-sm text-[var(--text-muted)] mb-4">
            {article.description}
          </p>

          <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-subtle)] dark:text-[var(--text-muted)] pt-4 border-t border-[var(--border-color)]">
            <div className="flex min-w-0 items-center gap-2">
              <User className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>
                By{" "}
                <Link
                  href={AUTHOR.path}
                  rel="author"
                  className="font-semibold text-[var(--text-main)] hover:text-[var(--accent-primary)] hover:underline"
                >
                  {AUTHOR.name}
                </Link>{" "}
                (
                <a
                  href={AUTHOR.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono hover:text-[var(--accent-primary)] hover:underline"
                >
                  @{AUTHOR.githubUsername}
                </a>
                )
              </span>
            </div>
            <div className="font-mono shrink-0">
              {article.wordCount} words
            </div>
          </div>
        </header>

        {/* Article Body Part 1 */}
        <article className="prose dark:prose-invert max-w-none text-sm">
          <MarkdownRenderer content={firstHalf} />
        </article>

        {/* Safe In-Content Ad Unit */}
        {showResourceAd && <AdBanner slot={ADSENSE_SLOTS.resourceArticle} />}

        {/* Article Body Part 2 */}
        {secondHalf.trim() && (
          <article className="prose dark:prose-invert max-w-none text-sm">
            <MarkdownRenderer content={secondHalf} />
          </article>
        )}

        {/* Primary Technical References */}
        {article.references.length > 0 && (
          <section
            aria-labelledby="article-references-heading"
            className="glass-layer-1 mt-8 rounded-2xl p-6"
          >
            <div className="flex items-center gap-2 mb-3">
              <BookMarked className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
              <h2 id="article-references-heading" className="text-sm font-bold text-[var(--text-main)]">
                Sources &amp; Technical References
              </h2>
            </div>
            <ul className="space-y-2 text-xs text-[var(--text-muted)]">
              {article.references.map((ref) => (
                <li key={ref.url} className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 break-words"
                    >
                      <span>{ref.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                    </a>
                    <span className="ml-2 text-[var(--text-subtle)]">({ref.publisher})</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="glass-layer-1 mt-6 rounded-xl p-4 text-sm text-[var(--text-muted)]">
          Ready to test these features directly?{" "}
          <Link href={guideHref} className="font-semibold text-[var(--accent-primary)] hover:underline">
            Read the matching section of the FileShare User Guide
          </Link>
          .
        </p>

        {/* Verified GitHub Author Box */}
        <aside className="glass-layer-2 my-10 p-6 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={AUTHOR.avatarUrl}
              alt={`${AUTHOR.name} GitHub avatar`}
              width={48}
              height={48}
              className="w-12 h-12 rounded-xl object-cover border border-[var(--border-color)] shrink-0"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[var(--text-main)]">
                  Written by{" "}
                  <Link href={AUTHOR.path} className="hover:text-[var(--accent-primary)] hover:underline">
                    {AUTHOR.name}
                  </Link>
                </h2>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  @{AUTHOR.githubUsername}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-lg">
                {AUTHOR.bio} · {AUTHOR.location}
              </p>
              <div className="mt-2 flex flex-wrap gap-4 text-xs">
                <Link href={AUTHOR.path} className="text-[var(--accent-primary)] hover:underline font-medium">
                  Author profile
                </Link>
                <a
                  href={AUTHOR.githubUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  GitHub
                </a>
                <a
                  href={AUTHOR.linkedinUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  LinkedIn
                </a>
                <a
                  href={AUTHOR.twitterUrl}
                  target="_blank"
                  rel="me noopener noreferrer"
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  X ({AUTHOR.twitterHandle})
                </a>
              </div>
            </div>
          </div>
          <Link
            href="/"
            className="w-full sm:w-auto shrink-0 px-4 py-2 min-h-11 sm:min-h-10 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] border border-[var(--btn-primary-border)] text-white text-xs font-semibold transition-colors inline-flex items-center justify-center"
          >
            Open Instant Workspace
          </Link>
        </aside>

        {/* Related Articles */}
        <section className="mt-12 pt-8 border-t border-[var(--border-color)]">
          <h2 className="text-xl font-bold mb-6 text-[var(--text-main)]">Related Articles</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.slug}
                href={`/resources/${rel.slug}`}
                className="glass-panel-interactive p-4 rounded-xl flex flex-col justify-between group"
              >
                <div>
                  <span className="text-xs font-mono text-[var(--accent-primary)] block mb-1">
                    {rel.category}
                  </span>
                  <h3 className="text-sm font-bold text-[var(--text-main)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2 mb-2">
                    {rel.title}
                  </h3>
                  <p className="text-xs text-[var(--text-muted)] line-clamp-2 mb-4">
                    {rel.description}
                  </p>
                </div>
                <div className="flex items-center justify-between text-xs text-[var(--text-subtle)] dark:text-[var(--text-muted)] font-mono">
                  <span>{rel.readTime}</span>
                  <ArrowRight className="w-3 h-3 text-[var(--accent-primary)] group-hover:translate-x-0.5 transition-transform" aria-hidden="true" />
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
