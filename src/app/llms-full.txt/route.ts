import { NextResponse } from "next/server";
import { getAllArticles } from "@/lib/articles";
import { INTENT_LANDINGS } from "@/lib/intentLandings";
import { HOMEPAGE_FAQ } from "@/lib/homepageFaq";
import { getAppUrl } from "@/lib/seo";

export const dynamic = "force-static";

export function GET() {
  const appUrl = getAppUrl();
  const articles = getAllArticles();

  const lines: string[] = [
    "# FileShare — Expanded Documentation (`llms-full.txt`)",
    "",
    `Canonical URL: ${appUrl}`,
    "Publisher: SHP Technology (Sandesh Patel)",
    "Product Model: Zero-registration collaborative Markdown notepad + 500 MB streamed file sharing vault.",
    "Security Note: Workspaces support optional per-slug bcrypt password locks (HS256 24h JWT sessions), but are NOT end-to-end encrypted; inactive workspaces may be pruned after 30 days.",
    "",
    "---",
    "",
    "## Workflow Landing Guides",
    "",
  ];

  for (const intent of INTENT_LANDINGS) {
    lines.push(`### ${intent.title}`);
    lines.push(`URL: ${appUrl}/${intent.slug}`);
    lines.push(intent.description);
    lines.push("");
    for (const step of intent.steps) {
      lines.push(`- **${step.title}**: ${step.description}`);
    }
    lines.push("");
  }

  lines.push("---", "", "## Engineering Articles", "");
  for (const article of articles) {
    lines.push(`### ${article.title}`);
    lines.push(
      `URL: ${appUrl}/resources/${article.slug} · Category: ${article.category} · Published: ${article.date} · ~${article.wordCount} words`
    );
    lines.push(article.description);
    lines.push("");
  }

  lines.push("---", "", "## Frequently Asked Questions", "");
  for (const item of HOMEPAGE_FAQ) {
    lines.push(`**Q: ${item.question}**`);
    lines.push(`A: ${item.answer}`);
    lines.push("");
  }

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
    },
  });
}
