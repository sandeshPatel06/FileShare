import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import { buildPageMetadata } from "@/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  path: "/resources",
  title: "Engineering Blog",
  socialTitle: "FileShare Engineering Resources & Guides | FileShare",
  description:
    "Explore the FileShare engineering blog and technical resource publications.",
  imagePath: "/resources/opengraph-image",
  noIndex: true,
  follow: true,
});

export default function BlogRedirect() {
  permanentRedirect("/resources");
}
