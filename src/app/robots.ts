import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/seo";

const DISALLOWED_WORKSPACE_AND_API = ["/api/", "/s/", "/projects/", "/refund"];

export default function robots(): MetadataRoute.Robots {
  const appUrl = getAppUrl();

  return {
    rules: [
      // Traditional search engines & Google AdSense verifiers
      {
        userAgent: [
          "Googlebot",
          "Googlebot-Image",
          "Googlebot-Video",
          "Bingbot",
          "DuckDuckBot",
          "Applebot",
          "YandexBot",
          "Mediapartners-Google",
          "Google-Display-Ads-Bot",
        ],
        allow: ["/", "/_next/static/"],
        disallow: DISALLOWED_WORKSPACE_AND_API,
      },
      // AI search discovery & live user-triggered assistants (explicitly allowed on public docs)
      {
        userAgent: [
          "OAI-SearchBot",
          "ChatGPT-User",
          "Claude-SearchBot",
          "Claude-User",
          "PerplexityBot",
          "Perplexity-User",
        ],
        allow: [
          "/",
          "/guide",
          "/resources",
          "/about",
          "/contact",
          "/phone-to-pc-transfer",
          "/share-large-files",
          "/shared-online-notepad",
          "/markdown-editor-online",
          "/for-workshops",
          "/hackmd-alternative",
          "/llms.txt",
          "/llms-full.txt",
          "/feed.xml",
        ],
        disallow: DISALLOWED_WORKSPACE_AND_API,
      },
      // AI model training bots & opt-out control tokens (explicitly blocked)
      {
        userAgent: [
          "GPTBot",
          "ClaudeBot",
          "anthropic-ai",
          "Google-Extended",
          "Applebot-Extended",
          "CCBot",
          "Bytespider",
          "FacebookBot",
        ],
        disallow: ["/"],
      },
      // Default crawler fallback
      {
        userAgent: "*",
        allow: ["/", "/_next/static/"],
        disallow: DISALLOWED_WORKSPACE_AND_API,
      },
    ],
    sitemap: [`${appUrl}/sitemap.xml`, `${appUrl}/sitemap-index.xml`],
    host: appUrl,
  };
}
