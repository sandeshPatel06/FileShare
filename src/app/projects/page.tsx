import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { ProjectsClient } from "./ProjectsClient";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    path: "/projects",
    title: "Workspaces Hub",
    socialTitle: "Workspaces Hub & Projects | FileShare",
    description:
      "Create an anonymous real-time Markdown workspace or revisit your recent spaces. 100% free, no registration required, with instant live sync and 500MB secure file vault.",
    keywords: [
      "online notepad no login",
      "free workspace without registration",
      "collaborative markdown scratchpad",
      "instant file sharing vault",
      "real time note sharing link",
      "anonymous notes hub",
    ],
    imageAlt: "FileShare Projects & Workspaces",
    noIndex: true,
    follow: true,
  });
}

export default function ProjectsPage() {
  return <ProjectsClient />;
}
