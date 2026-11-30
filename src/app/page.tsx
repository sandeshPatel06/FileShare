import { generateSlug } from "@/lib/slugGenerator";
import { LandingPage } from "@/components/LandingPage";
import { getAppUrl, getDefaultOgImages } from "@/lib/seo";
import { HOMEPAGE_FAQ } from "@/lib/homepageFaq";
import { getAllArticles } from "@/lib/articles";
import { INTENT_LANDINGS } from "@/lib/intentLandings";
import type { Metadata } from "next";

const appUrl = getAppUrl();

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: "Live Notes & 500MB File Sharing, No Sign-Up",
  description: "Write Markdown notes live and share files up to 500MB from one link. No account or email needed. Open a workspace and start writing.",
  keywords: [
    "online notepad without login",
    "real-time collaborative notepad",
    "file share text",
    "text sharing online",
    "share text with a link",
    "live URL sharing",
    "instant URL sharing",
    "temporary link sharing",
    "paste text online",
    "online clipboard sharing",
    "send text from phone to PC",
    "transfer text between devices",
    "anonymous text sharing",
    "shared URL notepad",
    "live shared notes",
    "collaborative text editor",
    "file sharing without registration",
    "500mb file sharing",
    "real-time markdown editor",
    "temporary workspace without sign up",
    "share files with a link",
    "anonymous file transfer",
    "file drop without login",
    "drag and drop file sharing",
    "large file transfer without account",
    "share notes online",
    "password protected notes",
    "qr code file transfer",
    "temporary file vault",
  ],
  alternates: {
    canonical: appUrl,
  },
  openGraph: {
    title: "Live Notes & 500MB File Sharing, No Sign-Up | FileShare",
    description: "Write Markdown notes together in real time and share files up to 500MB from one link. No account or email needed.",
    url: appUrl,
    siteName: "FileShare",
    locale: "en_US",
    type: "website",
    images: getDefaultOgImages(
      appUrl,
      "FileShare Logo: Real-Time Notes & File Vault"
    ),
  },
  twitter: {
    card: "summary_large_image",
    site: "@SandeshPat007",
    creator: "@SandeshPat007",
    title: "Live Notes & 500MB File Sharing, No Sign-Up | FileShare",
    description: "Write Markdown notes together in real time and share files up to 500MB from one link. No account or email needed.",
    images: [`${appUrl}/og-image.png`],
  },
};

export default function Home() {
  const defaultSlug = generateSlug();
  const resourceLinks = getAllArticles().map(({ slug, title, category }) => ({
    slug,
    title,
    category,
  }));
  const intentLinks = INTENT_LANDINGS.map(({ slug, title }) => ({
    slug,
    title,
  }));

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      "@id": `${appUrl}/#software`,
      name: "FileShare",
      url: appUrl,
      image: `${appUrl}/logo.png`,
      description:
        "A free web workspace for real-time Markdown notes and file sharing up to 500MB, with no account required.",
      applicationCategory: "ProductivityApplication",
      operatingSystem: "Web browser",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      featureList: [
        "Real-time collaborative Markdown editing",
        "File uploads up to 500MB",
        "Optional password protection",
        "QR code workspace sharing",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: HOMEPAGE_FAQ.map(({ question, answer }) => ({
        "@type": "Question",
        name: question,
        acceptedAnswer: {
          "@type": "Answer",
          text: answer,
        },
      })),
    },
  ];

  const serializedJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializedJsonLd }}
      />
      <LandingPage
        defaultSlug={defaultSlug}
        resourceLinks={resourceLinks}
        intentLinks={intentLinks}
      />
    </>
  );
}
