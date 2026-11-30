import type { Metadata } from "next";
import { getAppUrl, getDefaultOgImages } from "@/lib/seo";

const appUrl = getAppUrl();

export const metadata: Metadata = {
  title: "Contact & Support",
  description: "Get in touch with the FileShare team. Technical inquiries, feedback, DMCA notices, and user support.",
  alternates: {
    canonical: `${appUrl}/contact`,
  },
  openGraph: {
    title: "Contact Us & Support | FileShare",
    description: "Get in touch with the FileShare team for technical inquiries, DMCA notices, and support.",
    url: `${appUrl}/contact`,
    siteName: "FileShare",
    locale: "en_US",
    type: "website",
    images: getDefaultOgImages(
      appUrl,
      "FileShare Contact & Support | Real-Time Notes & File Sharing Vault"
    ),
  },
  twitter: {
    card: "summary_large_image",
    site: "@SandeshPat007",
    creator: "@SandeshPat007",
    title: "Contact Us & Support | FileShare",
    description: "Get in touch with the FileShare team for technical inquiries, DMCA notices, and user support.",
    images: [`${appUrl}/og-image.png`],
  },
};

export default function ContactLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const contactSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${appUrl}/contact#contact`,
    url: `${appUrl}/contact`,
    mainEntity: {
      "@type": "Organization",
      name: "SHP Technology",
      url: appUrl,
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: "sandeshpatel.sp.93@gmail.com",
        availableLanguage: "English",
        url: `${appUrl}/contact`,
      },
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(contactSchema).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  );
}
