import { notFound, redirect } from "next/navigation";
import { SharePage } from "@/components/SharePage";
import { slugSchema } from "@/lib/validators";
import { getAppUrl, getDefaultOgImages, getDefaultTwitter } from "@/lib/seo";
import {
  ensurePublicPageExists,
  getPageRecord,
  getPageRedirectTarget,
} from "@/lib/workspaceService";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const appUrl = getAppUrl();
  const { slug } = await params;
  const canonicalUrl = `${appUrl}/s/${slug}`;

  return {
    title: `${slug} | Live Workspace`,
    description: `Collaborate live in real-time at /s/${slug}. Instant markdown editing and file sharing vault.`,
    robots: {
      index: false,
      follow: false,
      noimageindex: true,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${slug} | FileShare Live Space`,
      description: `Real-time collaborative text and file sharing workspace at /s/${slug}.`,
      url: canonicalUrl,
      siteName: "FileShare",
      locale: "en_US",
      type: "website",
      images: getDefaultOgImages(appUrl, `FileShare Workspace - ${slug}`),
    },
    twitter: getDefaultTwitter({
      title: `${slug} | FileShare Live Space`,
      description: `Collaborate live in real-time at /s/${slug}.`,
      imageAlt: `FileShare Workspace - ${slug}`,
    }),
  };
}

function getDefaultStarterContent(slug: string): string {
  return `# /s/${slug}

Welcome to your live workspace. Type notes here in Markdown, or drag and drop files to share.
`;
}

export default async function SlugPage({ params }: Props) {
  const { slug } = await params;

  const parsed = slugSchema.safeParse(slug);
  if (!parsed.success) {
    notFound();
  }

  const starterContent = getDefaultStarterContent(slug);
  let page = await getPageRecord(slug);

  if (!page) {
    // Check if this slug was previously renamed; redirect() throws internally
    // so it must remain outside any catch block.
    const redirectTarget = await getPageRedirectTarget(slug);
    if (redirectTarget) {
      redirect(`/s/${redirectTarget}`);
    }

    try {
      await ensurePublicPageExists(slug, starterContent);
      page = { slug, isProtected: 0, content: starterContent };
    } catch {
      page = await getPageRecord(slug);
      if (!page) notFound();
    }
  }

  const effectiveContent =
    page.content && page.content.trim().length > 0 ? page.content : starterContent;

  return (
    <SharePage
      pageData={{
        slug: page.slug,
        isProtected: Boolean(page.isProtected),
        content: effectiveContent,
      }}
    />
  );
}
