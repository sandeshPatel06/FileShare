/**
 * SEO, Canonical URL, Open Graph & Twitter/X Metadata Helpers.
 *
 * - Forces https://filesp.pages.dev as canonical production host so staging
 *   or onrender domains never leak duplicate canonical URLs.
 * - Standardizes verified 1200x630 PNG preview images across social crawlers
 *   (Facebook, Instagram, LinkedIn, WhatsApp, Telegram, Discord, X).
 */

import type { Metadata } from "next";

export const CANONICAL_SITE_URL = "https://filesp.pages.dev";

export function getAppUrl(): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();

  if (process.env.NODE_ENV === "production") {
    return CANONICAL_SITE_URL;
  }

  if (!envUrl || envUrl.includes("onrender.com")) {
    return CANONICAL_SITE_URL;
  }

  return envUrl.replace(/\/+$/, "");
}

export const SITE_NAME = "FileShare";
export const DEFAULT_TWITTER_SITE = "@SandeshPat007";
export const DEFAULT_TWITTER_CREATOR = "@SandeshPat007";
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

export function getDefaultOgImages(
  appUrl: string,
  customAlt?: string,
  imagePath = "/og-image.png"
) {
  const resolvedUrl = imagePath.startsWith("http") ? imagePath : `${appUrl}${imagePath}`;
  return [
    {
      url: resolvedUrl,
      secureUrl: resolvedUrl,
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      alt:
        customAlt ||
        "FileShare — Free Real-Time Collaborative Markdown Notepad & 500MB File Vault",
      type: "image/png",
    },
  ];
}

export function getDefaultTwitter(options: {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  card?: "summary_large_image" | "summary";
}) {
  const appUrl = getAppUrl();
  const imageUrl = options.image || `${appUrl}/og-image.png`;
  return {
    card: options.card || ("summary_large_image" as const),
    site: DEFAULT_TWITTER_SITE,
    creator: DEFAULT_TWITTER_CREATOR,
    title: options.title,
    description: options.description,
    images: [
      {
        url: imageUrl,
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: options.imageAlt || options.title,
      },
    ],
  };
}

export function buildPageMetadata(options: {
  path: string;
  title: string;
  absoluteTitle?: boolean;
  description: string;
  socialTitle?: string;
  keywords?: string[];
  imagePath?: string;
  imageAlt?: string;
  ogType?: "website" | "article";
  noIndex?: boolean;
  follow?: boolean;
}): Metadata {
  const appUrl = getAppUrl();
  const normalizedPath = options.path === "/" ? "" : options.path;
  const canonicalUrl = `${appUrl}${normalizedPath}`;
  const socialTitle = options.socialTitle || `${options.title} | ${SITE_NAME}`;
  const ogImages = getDefaultOgImages(appUrl, options.imageAlt || socialTitle, options.imagePath);

  return {
    title: options.absoluteTitle ? { absolute: options.title } : options.title,
    description: options.description,
    ...(options.keywords ? { keywords: options.keywords } : {}),
    alternates: {
      canonical: canonicalUrl,
    },
    ...(options.noIndex
      ? {
          robots: {
            index: false,
            follow: options.follow ?? true,
          },
        }
      : {}),
    openGraph: {
      title: socialTitle,
      description: options.description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: "en_US",
      type: options.ogType ?? "website",
      images: ogImages,
    },
    twitter: getDefaultTwitter({
      title: socialTitle,
      description: options.description,
      image: ogImages[0].url,
      imageAlt: ogImages[0].alt,
    }),
  };
}

export function createBreadcrumbSchema(
  items: Array<{ name: string; url: string }>
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
