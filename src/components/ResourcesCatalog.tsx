"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Tag, User } from "lucide-react";
import type { Article } from "@/lib/articles";
import { AUTHOR } from "@/lib/author";

const CATEGORIES = [
  "All",
  "Collaboration",
  "Security",
  "Productivity",
  "Developer Tools",
] as const;

type FilterCategory = (typeof CATEGORIES)[number];

interface ResourcesCatalogProps {
  articles: Article[];
}

export function ResourcesCatalog({ articles }: ResourcesCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<FilterCategory>("All");

  const visibleArticles =
    activeCategory === "All"
      ? articles
      : articles.filter((article) => article.category === activeCategory);

  return (
    <section aria-label="Published articles">
      {/* Category Filter Pills (keeps all articles indexable in initial SSR HTML) */}
      <div
        role="group"
        aria-label="Filter articles by topic"
        className="flex flex-wrap items-center gap-2 mb-6"
      >
        {CATEGORIES.map((category) => {
          const count =
            category === "All"
              ? articles.length
              : articles.filter((a) => a.category === category).length;
          const isActive = activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => setActiveCategory(category)}
              aria-pressed={isActive}
              className={`inline-flex items-center gap-2 px-4 py-2 min-h-11 rounded-xl text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                isActive
                  ? "bg-[var(--btn-primary-bg)] text-white border border-[var(--btn-primary-border)]"
                  : "glass-layer-1 text-[var(--text-muted)] hover:text-[var(--text-main)]"
              }`}
            >
              <span>{category}</span>
              <span className="font-mono text-xs opacity-80">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Articles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-6">
        {visibleArticles.map((article) => (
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

              <h2 className="text-xl font-bold tracking-tight mb-2 text-[var(--text-main)] group-hover:text-[var(--accent-primary)] transition-colors">
                <Link href={`/resources/${article.slug}`}>
                  {article.title}
                </Link>
              </h2>

              <p className="text-sm text-[var(--text-muted)] mb-4">
                {article.description}
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--border-color)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-3 text-[var(--text-subtle)] dark:text-[var(--text-muted)]">
                <Link
                  href={AUTHOR.path}
                  className="inline-flex items-center gap-1 hover:text-[var(--accent-primary)] transition-colors"
                >
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{article.author}</span>
                </Link>
                <span aria-hidden="true">•</span>
                <time dateTime={article.publishedAt} className="font-mono">
                  {article.date}
                </time>
              </div>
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
  );
}
