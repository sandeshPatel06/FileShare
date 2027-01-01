import Link from "next/link";
import type { Metadata } from "next";
import { FileText } from "lucide-react";
import { Footer } from "@/components/Footer";
import { getAllArticles } from "@/lib/articles";
import { getAppUrl } from "@/lib/seo";
import type { IntentLanding } from "@/lib/intentLandings";

const appUrl = getAppUrl();

export function getIntentLandingMetadata(page: IntentLanding): Metadata {
  const canonicalUrl = `${appUrl}/${page.slug}`;

  return {
    title: {
      absolute: `${page.seoTitle} | FileShare`,
    },
    description: page.description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: page.seoTitle,
      description: page.description,
      url: canonicalUrl,
      siteName: "FileShare",
      locale: "en_US",
      type: "website",
      images: [
        {
          url: `${appUrl}/og-image.png`,
          width: 1200,
          height: 630,
          alt: `FileShare: ${page.title}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      site: "@SandeshPat007",
      creator: "@SandeshPat007",
      title: page.seoTitle,
      description: page.description,
      images: [`${appUrl}/og-image.png`],
    },
  };
}

export function IntentLandingPage({ page }: { page: IntentLanding }) {
  const articles = getAllArticles();
  const relatedArticles = page.articleSlugs
    .map((slug) => articles.find((article) => article.slug === slug))
    .filter((article) => article !== undefined);
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: page.faq.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    })),
  };
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: appUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: page.title,
        item: `${appUrl}/${page.slug}`,
      },
    ],
  };
  const jsonLd = JSON.stringify([faqSchema, breadcrumbSchema]).replace(
    /</g,
    "\\u003c",
  );

  return (
    <div className="min-h-dvh bg-transparent text-[var(--text-main)] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <header className="glass-layer-1 sticky top-0 z-40 border-x-0 border-t-0">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-sm font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-primary)] text-white">
              <FileText className="h-4 w-4" aria-hidden="true" />
            </span>
            FileShare
          </Link>
          <nav aria-label="Primary navigation" className="flex gap-4 text-xs text-[var(--text-muted)]">
            <Link href="/guide" className="hover:text-[var(--text-main)]">Guide</Link>
            <Link href="/resources" className="hover:text-[var(--text-main)]">Resources</Link>
            <Link href="/about" className="hover:text-[var(--text-main)]">About</Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <span>{page.title}</span>
        </nav>

        <section className="mb-12 border-b border-[var(--border-color)] pb-8">
          <p className="mb-4 text-xs font-mono uppercase tracking-wider text-[var(--accent-primary)]">
            FileShare use case
          </p>
          <h1 className="mb-4 text-4xl font-bold tracking-tight">
            {page.title}
          </h1>
          <p className="mb-4 max-w-3xl text-sm text-[var(--text-muted)]">
            {page.intro[0]}
          </p>
          <p className="max-w-3xl text-sm text-[var(--text-muted)]">
            {page.intro[1]}
          </p>
          <Link
            href="/#workspace-launcher"
            className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent-primary)] px-6 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Try a workspace
          </Link>
        </section>

        {page.sections.map((section) => (
          <section key={section.heading} className="mb-8 space-y-4">
            <h2 className="text-xl font-bold">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="text-sm text-[var(--text-muted)]"
              >
                {paragraph}
              </p>
            ))}
          </section>
        ))}

        <section className="glass-layer-2 my-12 rounded-2xl p-6 sm:p-8">
          <h2 className="mb-6 text-xl font-bold">How it works</h2>
          <ol className="space-y-4">
            {page.steps.map((step, index) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--accent-primary)] text-xs font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-sm font-semibold">{step.title}</h3>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="my-12">
          <h2 className="mb-4 text-xl font-bold">{page.comparisonTitle}</h2>
          <div className="glass-layer-2 overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[35rem] border-collapse text-left text-sm">
              <thead className="border-b border-[var(--border-color)]">
                <tr>
                  <th scope="col" className="p-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">Feature</th>
                  <th scope="col" className="p-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">FileShare</th>
                  <th scope="col" className="p-4 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">{page.alternativeLabel}</th>
                </tr>
              </thead>
              <tbody>
                {page.comparisonRows.map((row) => (
                  <tr key={row.feature} className="border-t border-[var(--border-color)]">
                    <th scope="row" className="p-4 font-medium">{row.feature}</th>
                    <td className="p-4 text-[var(--text-muted)]">{row.fileShare}</td>
                    <td className="p-4 text-[var(--text-muted)]">{row.alternative}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="my-12">
          <h2 className="mb-4 text-xl font-bold">Frequently asked questions</h2>
          <div className="glass-layer-2 divide-y divide-[var(--border-color)] rounded-2xl">
            {page.faq.map((item) => (
              <details key={item.question} className="group p-4">
                <summary className="cursor-pointer text-sm font-semibold">
                  {item.question}
                </summary>
                <p className="mt-4 text-sm text-[var(--text-muted)]">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </section>

        <section className="glass-layer-1 my-12 rounded-2xl p-6">
          <h2 className="mb-2 text-xl font-bold">Keep learning</h2>
          <p className="mb-4 text-sm text-[var(--text-muted)]">
            See the{" "}
            <Link
              href={`/guide#${page.guideSection}`}
              className="font-semibold text-[var(--accent-primary)] hover:underline"
            >
              matching section in the FileShare guide
            </Link>
            , then explore these related resources:
          </p>
          <ul className="space-y-2 text-sm">
            {relatedArticles.map((article) => (
              <li key={article.slug}>
                <Link
                  href={`/resources/${article.slug}`}
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  {article.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="glass-layer-2 my-12 rounded-2xl p-6 text-center sm:p-8">
          <h2 className="text-xl font-bold">Open a workspace in your browser</h2>
          <p className="mx-auto my-4 max-w-xl text-sm text-[var(--text-muted)]">
            Start with a link, write or upload what you need, and share the workspace with your collaborators.
          </p>
          <Link
            href="/#workspace-launcher"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--accent-primary)] px-6 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            Create a free workspace
          </Link>
        </section>
      </main>
      <Footer />
    </div>
  );
}
