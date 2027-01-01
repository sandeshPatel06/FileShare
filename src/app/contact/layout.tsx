import type { Metadata } from "next";
import { buildPageMetadata, createBreadcrumbSchema, getAppUrl } from "@/lib/seo";

const appUrl = getAppUrl();

export const metadata: Metadata = buildPageMetadata({
  path: "/contact",
  title: "Contact & Support",
  socialTitle: "Contact Us & Support | FileShare",
  description:
    "Get in touch with the FileShare team. Technical inquiries, feedback, DMCA notices, and user support.",
  imageAlt: "FileShare Contact & Support | Real-Time Notes & File Sharing Vault",
});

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
          __html: JSON.stringify([
            contactSchema,
            createBreadcrumbSchema([
              { name: "Home", url: appUrl },
              { name: "Contact", url: `${appUrl}/contact` },
            ]),
          ]).replace(/</g, "\\u003c"),
        }}
      />
      {children}
    </>
  );
}
